// Pindah layar lewat dropdown, dan skala bingkai HP agar muat di layar kecil.
(function () {
  var jump = document.getElementById('mk-jump');
  if (jump) jump.addEventListener('change', function () { location.href = jump.value; });

  var phone = document.querySelector('.mk-phone');
  function fit() {
    if (!phone) return;
    var scale = Math.min(1, window.innerWidth / 390);
    phone.style.zoom = scale < 1 ? String(scale) : '';
  }
  fit();
  window.addEventListener('resize', fit);
})();
