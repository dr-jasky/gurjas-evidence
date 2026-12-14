const data = [["Albania", "ALB", 998, 21.116], ["Algeria", "DZA", 1004, 17.3805], ["Argentina", "ARG", 999, 16.7], ["Armenia", "ARM", 999, 32.237], ["Azerbaijan", "AZE", 999, 10.281], ["Bangladesh", "BGD", 999, 7.0147], ["Belize", "BLZ", 507, 36.6661], ["Benin", "BEN", 1000, 14.5977], ["Bolivia", "BOL", 996, 18.8071], ["Bosnia and Herzegovina", "BIH", 995, 47.3326], ["Botswana", "BWA", 996, 11.5319], ["Brazil", "BRA", 976, 21.7816], ["Bulgaria", "BGR", 998, 39.8023], ["Burkina Faso", "BFA", 1000, 15.7086], ["Cambodia", "KHM", 1000, 16.5157], ["Cameroon", "CMR", 994, 16.8909], ["Chad", "TCD", 997, 7.6339], ["China", "CHN", 4011, 55.3236], ["Colombia", "COL", 999, 14.2802], ["Comoros", "COM", 946, 19.4596], ["Costa Rica", "CRI", 998, 19.6769], ["Croatia", "HRV", 995, 29.7913], ["Côte d’Ivoire", "CIV", 998, 14.1007], ["DR Congo", "COD", 1000, 24.0843], ["Dominican Republic", "DOM", 977, 30.154], ["Ecuador", "ECU", 994, 11.4536], ["Egypt", "EGY", 1001, 8.8644], ["El Salvador", "SLV", 997, 17.0585], ["Eswatini", "SWZ", 1041, 6.9495], ["Ethiopia", "ETH", 1001, 7.508], ["Gabon", "GAB", 995, 13.5559], ["Georgia", "GEO", 998, 22.6601], ["Ghana", "GHA", 998, 21.5306], ["Guatemala", "GTM", 986, 12.2788], ["Guinea", "GIN", 1000, 9.8494], ["Honduras", "HND", 996, 20.0866], ["India", "IND", 3000, 7.395], ["Indonesia", "IDN", 1067, 12.5134], ["Iran", "IRN", 1008, 30.5403], ["Iraq", "IRQ", 993, 32.7005], ["Jordan", "JOR", 999, 22.5923], ["Kazakhstan", "KAZ", 995, 11.989], ["Kenya", "KEN", 999, 13.4495], ["Kosovo", "XKX", 1000, 30.5952], ["Kyrgyz Republic", "KGZ", 1000, 25.4548], ["Lao PDR", "LAO", 999, 26.3285], ["Lebanon", "LBN", 1010, 20.9152], ["Liberia", "LBR", 1000, 23.6595], ["Libya", "LBY", 996, 39.6861], ["Madagascar", "MDG", 994, 5.2051], ["Malawi", "MWI", 999, 13.4447], ["Malaysia", "MYS", 998, 20.1431], ["Mali", "MLI", 999, 16.492], ["Mauritania", "MRT", 1000, 21.4723], ["Mauritius", "MUS", 996, 26.793], ["Mexico", "MEX", 1045, 11.6523], ["Moldova", "MDA", 995, 19.9862], ["Mongolia", "MNG", 999, 19.743], ["Montenegro", "MNE", 998, 29.6027], ["Morocco", "MAR", 1010, 12.6755], ["Mozambique", "MOZ", 1000, 13.6626], ["Namibia", "NAM", 989, 7.5032], ["Nepal", "NPL", 1000, 13.9332], ["Nicaragua", "NIC", 1121, 23.7672], ["Niger", "NER", 998, 8.6088], ["Nigeria", "NGA", 998, 7.6006], ["North Macedonia", "MKD", 1000, 30.2372], ["Oman", "OMN", 970, 16.8888], ["Pakistan", "PAK", 999, 5.3031], ["Panama", "PAN", 1007, 14.7435], ["Paraguay", "PRY", 996, 18.179], ["Peru", "PER", 999, 19.1709], ["Philippines", "PHL", 1000, 3.9756], ["Poland", "POL", 1002, 27.828], ["Republic of the Congo", "COG", 997, 12.0881], ["Romania", "ROU", 1000, 33.6235], ["Saudi Arabia", "SAU", 1018, 40.183], ["Senegal", "SEN", 999, 11.4745], ["Serbia", "SRB", 999, 38.1083], ["Sierra Leone", "SLE", 1001, 11.1596], ["South Africa", "ZAF", 961, 12.6675], ["Sri Lanka", "LKA", 1000, 4.578], ["Tajikistan", "TJK", 998, 33.4662], ["Tanzania", "TZA", 1000, 10.567], ["Thailand", "THA", 995, 21.3122], ["The Gambia", "GMB", 1005, 14.4773], ["Togo", "TGO", 998, 20.5866], ["Tunisia", "TUN", 1000, 19.7891], ["Türkiye", "TUR", 1000, 21.414], ["Uganda", "UGA", 998, 14.7588], ["Ukraine", "UKR", 998, 42.1866], ["Uzbekistan", "UZB", 999, 25.8655], ["Venezuela", "VEN", 999, 15.3483], ["Viet Nam", "VNM", 998, 38.9317], ["West Bank and Gaza", "PSE", 999, 29.5036], ["Zambia", "ZMB", 1000, 13.9835], ["Zimbabwe", "ZWE", 1000, 8.2849]];
const inspect = document.querySelector('#inspect');
const dialog = document.querySelector('dialog');
const economy = document.querySelector('#economy');
if (typeof dialog.showModal === 'function') {
  data.forEach(([name,code]) => economy.add(new Option(name,code,false,code === 'IND')));
  function readSample() {
    const [name,code,count,share] = data[economy.selectedIndex];
    document.querySelector('#value').textContent = share.toFixed(1) + '%';
    document.querySelector('#sample').textContent = 'Weighted share · ' + count.toLocaleString('en-US') + ' adults surveyed';
  }
  readSample();
  economy.addEventListener('change',readSample);
  inspect.setAttribute('aria-haspopup','dialog');
  inspect.addEventListener('click',e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('click',e => {if(e.target === dialog) dialog.close()});
  dialog.addEventListener('close',() => inspect.focus({preventScroll:true}));
}

// Keep bookmarked public sections reachable inside the compact homepage.
function openSectionForHash() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const target = document.getElementById(id);
  const disclosure = target && target.closest('#public-scope-details');
  if (disclosure && !disclosure.open) {
    disclosure.open = true;
    requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
  }
}
window.addEventListener('hashchange', openSectionForHash);
openSectionForHash();
