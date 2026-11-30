// A "till device" is a screen at the restaurant that waiters use. A manager marks it once on that
// device; from then on it opens straight to the PIN pad. The mark is stored on the device only.
const KEY='b360_till_device';
export function isTillDevice(){try{return localStorage.getItem(KEY)==='1'}catch{return false}}
export function setTillDevice(on){try{on?localStorage.setItem(KEY,'1'):localStorage.removeItem(KEY)}catch{/* storage blocked: nothing to remember */}}
