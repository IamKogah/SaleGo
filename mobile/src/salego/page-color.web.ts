// Safari pinta la franja de la hora y los bordes con el fondo de la página, no con el de la app.
export function pageColor(color:string){
 if(typeof document==='undefined')return;
 document.documentElement.style.backgroundColor=color;document.body.style.backgroundColor=color;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',color);
}
