// Fixed alphabet + terminal z: no partial matches, opaque payloads, raw paths or user strings.
export function fromPouch(hash){
  const m=/^#v1\.([0-7])([0-9a-k])([0-7])([hps]{1,3})z$/.exec(hash);
  if(!m || new Set(m[4]).size!==m[4].length)return null;
  return {silk:+m[1],mark:parseInt(m[2],36),tint:+m[3],wishes:[...m[4]].map(k=>({h:2,p:5,s:10})[k])};
}
export const giftCode=(count,tree,rise)=>`#p1.${((1<<count)-1).toString(16).padStart(2,'0')}${(tree?1:0)+(rise?2:0)}z`;
