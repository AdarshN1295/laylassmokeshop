export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname.startsWith('/api/admin-assets/'))return env.ASSETS.fetch(request);
  if(url.pathname==='/api'||url.pathname.startsWith('/api/')||url.pathname.startsWith('/uploads/')){
   if(env.BACKEND_ORIGIN){const target=new URL(url.pathname+url.search,env.BACKEND_ORIGIN);return fetch(new Request(target,request));}
   return Response.json({success:false,message:'The backend API has not been connected to this Cloudflare frontend deployment.'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
  let response=await env.ASSETS.fetch(request);
  if(response.status!==404)return response;
  if(!request.headers.get('accept')?.includes('text/html'))return response;
  url.pathname=url.pathname==='/admin'||url.pathname.startsWith('/admin/')?'/admin/index.html':'/index.html';url.search='';
  return env.ASSETS.fetch(new Request(url,request));
 }
};
