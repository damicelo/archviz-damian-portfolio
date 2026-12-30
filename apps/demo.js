const get=id=>document.getElementById(id)
const slide=get("offset")
function draw(){
 const d=Number(slide.value),x=20+20*d,over=Math.max(0,4-d)
 const fmt=n=>n.toLocaleString(document.documentElement.lang,{minimumFractionDigits:1,maximumFractionDigits:1})+" m"
 get("house").setAttribute("transform","translate("+x+" 88)")
 get("excess").setAttribute("width",20*over)
 get("measure").setAttribute("x2",x)
 get("tick").setAttribute("x",x-1)
 get("metres").textContent=fmt(d)
 slide.setAttribute("aria-valuetext",fmt(d))
 const status=get("result")
 status.classList.toggle("warn",over>0)
 status.textContent=over>0?status.dataset.over+" · "+fmt(over):status.dataset.ok
}
slide.addEventListener("input",draw)
draw()