import React,{useEffect,useRef} from 'react';
import {View} from 'react-native';
import {Text} from './text';
import MapView,{Marker} from 'react-native-maps';
import type {MapProps} from './nearby-types';
// iPhone usa Apple Maps, sin clave ni costo. Android usa Google Maps: en Expo Go funciona sin clave propia.
export default function NearbyMap({clusters,target,targetKey,position,selected,accent,onAccent,dark,onRegion,onSelect}:MapProps){
 const map=useRef<React.ComponentRef<typeof MapView>>(null),first=useRef(true);
 useEffect(()=>{if(first.current){first.current=false;return}map.current?.animateToRegion(target,350)},[targetKey]);
 return <MapView ref={map} style={{flex:1}} initialRegion={target} userInterfaceStyle={dark?'dark':'light'} rotateEnabled={false} pitchEnabled={false} toolbarEnabled={false} showsPointsOfInterests={false} onRegionChangeComplete={r=>onRegion(r)} accessibilityLabel="Mapa de locales con beneficios">
  {clusters.map(c=><Marker key={c.key+(c.key===selected?'|x':'')} coordinate={{latitude:c.lat,longitude:c.lon}} anchor={{x:.5,y:.5}} onPress={()=>onSelect(c)} accessibilityLabel={c.places.length>1?c.places.length+' locales':c.places[0].name}>
   <View style={{minWidth:36,height:36,paddingHorizontal:8,borderRadius:18,alignItems:'center',justifyContent:'center',backgroundColor:c.key===selected?onAccent:accent,borderWidth:2,borderColor:c.key===selected?accent:onAccent}}><Text allowFontScaling={false} style={{fontSize:13,fontWeight:'800',color:c.key===selected?accent:onAccent}}>{c.places.length>1?c.places.length:'%'}</Text></View>
  </Marker>)}
  {position&&<Marker coordinate={{latitude:position.lat,longitude:position.lon}} anchor={{x:.5,y:.5}} accessibilityLabel="Tu ubicación aproximada"><View style={{width:20,height:20,borderRadius:10,backgroundColor:'#2F7BF6',borderWidth:3,borderColor:'#FFFFFF'}}/></Marker>}
 </MapView>;
}
