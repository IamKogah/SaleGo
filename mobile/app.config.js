// app.json sigue siendo la configuración. La versión web de la beta vive en /app.
module.exports=({config})=>process.env.SALEGO_WEB_BASE==='/app'?{...config,experiments:{...config.experiments,baseUrl:'/app'}}:config;
