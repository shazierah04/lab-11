
const $ = id => document.getElementById(id);

let client;

function decide(t,v) {

    if(t>=60 && v>=4)
        return ["Critical","red","Inspect cooling and mechanics"];

    if(t>=80)
        return ["Critical","red","Inspect thermal condition"];

    if(t>=60)
        return ["Warning","orange","Inspect cooling"];

    if(v>=4)
        return ["Warning","orange","Inspect mechanics"];

    return ["Normal","green","Continue monitoring"];
}

function show(t,v) {

    if(!Number.isFinite(t)||!Number.isFinite(v)) return;

    const [state,color,action]=decide(t,v);

    $("reading").textContent =
        t+" C | "+v+" mm/s | "+state+" | "+action;

    $("motor").setAttribute("color",color);

    $("label").setAttribute(
        "value",
        t+" C | "+v+" mm/s | "+state
    );
}

function localReading() {
    show(
        Number($("temp").value),
        Number($("vib").value)
    );
}

function local() {

    if(client) {
        client.end(true);
        client=null;
    }

    $("network").textContent="Local mode";

    $("temp").disabled=false;
    $("vib").disabled=false;

    localReading();
}

$("local").onclick=local;

$("temp").oninput=localReading;
$("vib").oninput=localReading;

$("connect").onclick=()=>{

    const g=$("group").value.trim();

    if(!/^[a-zA-Z0-9_-]{6,40}$/.test(g)) {
        $("network").textContent="Invalid group code";
        return;
    }

    if(client) client.end(true);

    $("temp").disabled=true;
    $("vib").disabled=true;

    $("network").textContent="Connecting...";

    client=mqtt.connect(
        "wss://broker.emqx.io:8084/mqtt",
        {
            reconnectPeriod:0,
            connectTimeout:10000
        }
    );

    client.on("connect",()=>client.subscribe(
        "tec611/motor11/"+g,
        err=>$("network").textContent=
            err?"Subscribe failed":"Subscribed"
    ));

    client.on("message",(topic,msg)=>{

        try {

            const data=JSON.parse(msg.toString());

            show(data.temperature,data.vibration);

        } catch(e){}

    });

    client.on("error",()=>{
        $("network").textContent="MQTT error";
    });

    client.on("close",()=>{
        $("network").textContent="Disconnected";
    });

};

local();
