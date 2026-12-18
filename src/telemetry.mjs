export function readReport(){try{return JSON.parse(localStorage.getItem('redline.testReport')||'[]')}catch{return []}}
export function saveReport(samples){try{localStorage.setItem('redline.testReport',JSON.stringify(samples));return true}catch{return false}}
export function exportReport(samples){const url=URL.createObjectURL(new Blob([JSON.stringify({units:{speed:'m/s',trackError:'m',t:'s'},samples},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='redline-test-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
