// The preview is public. Only the buyer's browser carries the code to the shop.
if (/^#gift=[0-9a-f]{20}$/i.test(location.hash)) {
  location.replace('/belgrade/' + location.hash);
}
