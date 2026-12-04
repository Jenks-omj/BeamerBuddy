// The debug handle added (only) to baseline and debug builds. It must be evaluated inside the app's own scope.
export const DEBUG_HANDLE = `window.__bb={get S(){return S},set S(v){S=v},get LIB(){return LIB},get PJ(){return PJ},get stats(){return stats},
get dirty(){return dirty},get draft(){return draft},get tab(){return tab},get surfaces(){return surfaces},preset,afterLoad,baseState,freshState,setTab,setView,syncHeader,
loadModelData,render,compute,openSheet,closeSheet};`;
