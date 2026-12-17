import {hashes} from './e11-hashes.mjs';

export async function digest(data) {
  const bytes = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(bytes), b=>b.toString(16).padStart(2,'0')).join('');
}

// Called only behind the GitHub gate. Never forward cookies to the binding.
export async function verifyRelease(origin, assets) {
  const mismatches=[];
  for (const [path,expected] of Object.entries(hashes)) {
    const url=new URL(path==='/index.html'?'/':path, origin);
    const res=await assets.fetch(new Request(url,{redirect:'manual'}));
    if (res.status!==200 || await digest(await res.arrayBuffer())!==expected) mismatches.push(path);
  }
  const ok=!mismatches.length;
  return Response.json({ok,build:ok?'6.9.6-e11.1':null,checked:Object.keys(hashes).length,mismatches},
    {status:ok?200:503});
}
