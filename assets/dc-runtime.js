/*
 * Runtime kecil untuk halaman mockup.
 * Setiap halaman punya <template id="dc-template"> berisi markup dengan:
 *   {{ path }}               nilai dari renderVals()
 *   <sc-for list as>         perulangan
 *   <sc-if value>            tampil jika nilai truthy
 *   onClick / onChange       handler dari renderVals()
 * dan satu class Component extends DCLogic dengan renderVals().
 * setState() menggambar ulang halaman tanpa mengosongkan isian form.
 */
(function () {
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\{\{\s*([^}]+?)\s*\}\}$/;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var app, inst, queued = false;

  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  DCLogic.prototype.setState = function (patch) {
    var p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    this.state = Object.assign({}, this.state, p);
    schedule();
  };
  DCLogic.prototype.forceUpdate = function () { schedule(); };
  window.DCLogic = DCLogic;

  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.');
    var v, found = false;
    for (var s = scope; s; s = s.parent) {
      if (Object.prototype.hasOwnProperty.call(s.vars, parts[0])) { v = s.vars[parts[0]]; found = true; break; }
    }
    if (!found) return undefined;
    for (var i = 1; i < parts.length && v != null; i++) v = v[parts[i]];
    return v;
  }

  function evalAttr(value, scope) {
    var m = value.match(WHOLE);
    if (m) return lookup(m[1], scope);
    if (value.indexOf('{{') === -1) return value;
    return value.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null ? '' : String(v); });
  }

  function buildChildren(tplParent, scope, out) {
    for (var n = tplParent.firstChild; n; n = n.nextSibling) build(n, scope, out);
  }

  function build(t, scope, out) {
    if (t.nodeType === 3) {
      var text = t.nodeValue;
      if (text.indexOf('{{') !== -1) {
        text = text.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null ? '' : String(v); });
      }
      out.appendChild(document.createTextNode(text));
      return;
    }
    if (t.nodeType !== 1) return;
    var tag = t.localName;
    if (tag === 'sc-for') {
      var list = evalAttr(t.getAttribute('list') || '', scope) || [];
      var as = t.getAttribute('as') || 'item';
      for (var i = 0; i < list.length; i++) {
        var vars = { $index: i };
        vars[as] = list[i];
        buildChildren(t, { vars: vars, parent: scope }, out);
      }
      return;
    }
    if (tag === 'sc-if') {
      if (evalAttr(t.getAttribute('value') || '', scope)) buildChildren(t, scope, out);
      return;
    }
    var el = t.namespaceURI === SVG_NS ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
    for (var a = 0; a < t.attributes.length; a++) {
      var name = t.attributes[a].name;
      if (name.indexOf('hint-') === 0) continue;
      var v = evalAttr(t.attributes[a].value, scope);
      if (name.length > 2 && name.indexOf('on') === 0) {
        if (typeof v === 'function') { el.__h = el.__h || {}; el.__h[name.slice(2)] = v; }
        continue;
      }
      if (name === 'defaultchecked') { if (v === '' || v === true || v === 'true') el.setAttribute('checked', ''); continue; }
      if (name === 'defaultvalue') { if (v != null) el.setAttribute('value', String(v)); continue; }
      if (name === 'checked' && typeof v === 'boolean') { el.__checked = v; el.checked = v; if (v) el.setAttribute('checked', ''); continue; }
      if (v === true) { el.setAttribute(name, name.indexOf('aria-') === 0 ? 'true' : ''); continue; }
      if (v === false) { if (name.indexOf('aria-') === 0) el.setAttribute(name, 'false'); continue; }
      if (v == null) continue;
      el.setAttribute(name, String(v));
    }
    buildChildren(t, scope, el);
    out.appendChild(el);
  }

  function sameKind(o, n) {
    return o.nodeType === n.nodeType && (o.nodeType !== 1 || (o.namespaceURI === n.namespaceURI && o.localName === n.localName));
  }

  function morphChildren(oldP, newP) {
    var oldKids = Array.prototype.slice.call(oldP.childNodes);
    var newKids = Array.prototype.slice.call(newP.childNodes);
    for (var i = 0; i < newKids.length; i++) {
      var n = newKids[i], o = oldKids[i];
      if (!o) { oldP.appendChild(n); continue; }
      if (!sameKind(o, n)) { oldP.replaceChild(n, o); continue; }
      if (o.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; continue; }
      if (o.nodeType === 1) morphEl(o, n);
    }
    for (var j = newKids.length; j < oldKids.length; j++) oldP.removeChild(oldKids[j]);
  }

  function morphEl(o, n) {
    var keepOpen = o.localName === 'details';
    var oa = Array.prototype.slice.call(o.attributes);
    for (var i = 0; i < oa.length; i++) {
      if (keepOpen && oa[i].name === 'open') continue;
      if (!n.hasAttribute(oa[i].name)) o.removeAttribute(oa[i].name);
    }
    for (var j = 0; j < n.attributes.length; j++) {
      var a = n.attributes[j];
      if (keepOpen && a.name === 'open') continue;
      if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
    }
    o.__h = n.__h;
    if (n.__checked !== undefined) o.checked = n.__checked;
    morphChildren(o, n);
  }

  function render() {
    queued = false;
    var vals = inst.renderVals() || {};
    var tpl = document.getElementById('dc-template');
    var next = document.createElement('div');
    buildChildren(tpl.content, { vars: vals, parent: null }, next);
    morphChildren(app, next);
  }

  function schedule() {
    if (queued || !app) return;
    queued = true;
    (window.requestAnimationFrame || setTimeout)(render);
  }

  function toast(msg) {
    var t = document.querySelector('.mk-toast');
    if (!t) { t = document.createElement('div'); t.className = 'mk-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t.__timer);
    t.__timer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  window.DC = {
    mount: function (Component) {
      app = document.getElementById('app');
      inst = new Component({});
      ['click', 'change', 'input'].forEach(function (type) {
        app.addEventListener(type, function (e) {
          for (var el = e.target; el && el !== app; el = el.parentNode) {
            if (el.__h && el.__h[type]) { el.__h[type].call(inst, e); return; }
          }
        });
      });
      app.addEventListener('submit', function (e) { e.preventDefault(); toast('Ini mockup: formulir belum terhubung ke sistem.'); });
      app.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href="#"]');
        if (a) { e.preventDefault(); toast('Halaman ini belum termasuk dalam mockup.'); }
      });
      render();
    },
    toast: toast
  };
})();
