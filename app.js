
const $ = id => document.getElementById(id);

let client;

function decide(t, v) {

    if (t >= 80) {
        return ["Critical: thermal", "red",
                "Request inspection"];
    }

    if (t >= 60 && v >= 4) {
        return ["Critical: combined", "red",
                "Inspect motor immediately"];
    }

    if (v >= 4) {
        return ["Warning: mechanical", "orange",
                "Inspect mechanical components"];
    }

    if (t >= 60) {
        return ["Warning: cooling", "orange",
                "Inspect cooling system"];
    }

    return ["Normal", "green",
            "Continue monitoring"];
}

function show(t, v) {

    if (
        typeof t !== "number" ||
        typeof v !== "number" ||
        !Number.isFinite(t) ||
        !Number.isFinite(v)
    ) return;

    const [state, color, action] = decide(t, v);

    $("reading").textContent =
        t + " °C | " + v + " mm/s | " +
        state + " | " + action;

    $("motor").setAttribute("color", color);

    $("label").setAttribute(
        "value",
        t + " °C | " + v + " mm/s | " + state
    );
}

function local() {

    if (client) {
        client.end(true);
        client = null;
    }

    $("network").textContent = "Local mode";

    $("temp").disabled = false;
    $("vib").disabled = false;

    show(
        Number($("temp").value),
        Number($("vib").value)
    );
}

$("local").onclick = local;

$("temp").oninput = () => {
    show(
        Number($("temp").value),
        Number($("vib").value)
    );
};

$("vib").oninput = () => {
    show(
        Number($("temp").value),
        Number($("vib").value)
    );
};

$("connect").onclick = () => {

    const g = $("group").value.trim();

    if (!/^[a-zA-Z0-9_-]{6,40}$/.test(g)) {
        $("network").textContent = "Invalid group code";
        return;
    }

    if (client) client.end(true);

    $("temp").disabled = true;
    $("vib").disabled = true;

    $("network").textContent = "Connecting...";

    client = mqtt.connect(
        "wss://broker.emqx.io:8084/mqtt",
        {
            reconnectPeriod: 0,
            connectTimeout: 10000
        }
    );

    client.on("connect", () => {

        client.subscribe(
            "tec611/motor11/" + g,
            err => {
                $("network").textContent =
                    err ? "Subscribe failed" : "Subscribed";
            }
        );

    });

    client.on("message", (topic, msg) => {

        try {

            const data = JSON.parse(msg.toString());

            show(
                Number(data.temperature),
                Number(data.vibration)
            );

        } catch (e) {
            console.log("Invalid sensor data");
        }

    });

    client.on("error", () => {
        $("network").textContent = "MQTT error";
    });

    client.on("close", () => {
        $("network").textContent = "Disconnected";
    });

};

local();
