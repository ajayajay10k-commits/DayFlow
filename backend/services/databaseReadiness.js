// Keep one probe in flight and let the HTTP server start while the database warms up.
export function createDatabaseReadiness({
  probe,
  isTransient=()=>true,
  schedule=setTimeout,
  cancel=clearTimeout,
  log=()=>{},
  intervalMs=30000,
}={}) {
  let state="starting", stopped=true, timer=null, active=null, failures=0, generation=0;
  let lastCheckedAt=null;
  const clear=()=>{if(timer!==null){cancel(timer);timer=null;}};
  const later=ms=>{
    clear();
    if(stopped)return;
    timer=schedule(()=>{timer=null;void check();},ms);
    timer?.unref?.();
  };
  const check=()=>{
    if(stopped)return Promise.resolve();
    if(active)return active;
    clear();
    const version=generation;
    let wait=intervalMs;
    active=Promise.resolve().then(probe).then(()=>{
      if(version!==generation)return;
      if(state!=="ready")log({event:"database_ready"});
      state="ready";failures=0;lastCheckedAt=new Date().toISOString();
    }).catch(error=>{
      if(version!==generation)return;
      failures+=1;lastCheckedAt=new Date().toISOString();
      if(state!=="unavailable")log({event:"database_unavailable",code:error?.code||error?.errorCode||error?.name||"unknown"});
      state="unavailable";
      wait=isTransient(error)?Math.min(30000,1000*2**Math.min(failures-1,5)):60000;
    }).finally(()=>{
      active=null;
      later(version===generation?wait:1000);
    });
    return active;
  };
  return {
    start(){if(!stopped)return active||Promise.resolve();stopped=false;return check();},
    stop(){stopped=true;generation+=1;clear();},
    markUnavailable(){
      // A failed request can reflect a busy connection pool. Verify the
      // database before blocking every request on the instance.
      if(!stopped&&!active)void check();
    },
    snapshot(){return {state,lastCheckedAt};},
  };
}
