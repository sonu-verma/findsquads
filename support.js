/* Minimal standalone runtime for the SportsSquad prototype screens.
 * Renders <x-dc> templates: {{holes}}, <sc-if>, <sc-for>, onX="{{fn}}" handlers,
 * and a DCLogic class with state / setState. No dependencies. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    'x-dc{display:none!important}' +
    'html body{margin:0;background:#E5E7EB;min-height:100vh;display:flex;align-items:flex-start;justify-content:center}' +
    '#dc-root{transform-origin:top center;margin-top:20px}' +
    '#dc-root .app{border-radius:36px;box-shadow:0 20px 60px rgba(0,0,0,.18),0 0 0 10px #111827}' +
    '@media (max-width:500px){html body{background:#fff;display:block}#dc-root{margin:0;transform:none!important}' +
    '#dc-root .app{width:100vw;height:100vh;height:100dvh;border-radius:0;box-shadow:none}}';
  document.head.appendChild(css);

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (p) {
    var next = typeof p === 'function' ? p(this.state, this.props) : p;
    this.state = Object.assign({}, this.state, next);
    if (this.__render) this.__render();
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__render) this.__render(); };
  DCLogic.prototype.renderVals = function () { return {}; };
  window.DCLogic = DCLogic;

  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g, WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;

  function lookup(path, scope) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null ? '' : String(v); });
  }

  function build(node, scope, out) {
    if (node.nodeType === 3) { out.push(document.createTextNode(interp(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    if (tag === 'helmet') return;
    if (tag === 'sc-if') {
      var m = WHOLE.exec(node.getAttribute('value') || '');
      if (m && lookup(m[1], scope)) kids(node, scope, out);
      return;
    }
    if (tag === 'sc-for') {
      var lm = WHOLE.exec(node.getAttribute('list') || ''), as = node.getAttribute('as') || 'item';
      var list = lm ? lookup(lm[1], scope) : null;
      (list || []).forEach(function (item, i) {
        var s = Object.create(scope); s[as] = item; s.$index = i;
        kids(node, s, out);
      });
      return;
    }
    var el = node.namespaceURI && node.namespaceURI !== 'http://www.w3.org/1999/xhtml'
      ? document.createElementNS(node.namespaceURI, node.tagName)
      : document.createElement(tag);
    for (var i = 0; i < node.attributes.length; i++) {
      var a = node.attributes[i], name = a.name, val = a.value;
      if (name.indexOf('hint-') === 0) continue;
      var whole = WHOLE.exec(val);
      if (/^on[a-z]+$/i.test(name)) {
        var fn = whole ? lookup(whole[1], scope) : null;
        if (typeof fn === 'function') el.addEventListener(name.slice(2).toLowerCase(), fn);
        continue;
      }
      if (whole) {
        var v = lookup(whole[1], scope);
        if (v === false || v == null) { if (/^aria-/.test(name)) el.setAttribute(name, 'false'); continue; }
        el.setAttribute(name, String(v));
      } else {
        el.setAttribute(name, val.indexOf('{{') >= 0 ? interp(val, scope) : val);
      }
    }
    var children = [];
    kids(node, scope, children);
    children.forEach(function (c) { el.appendChild(c); });
    if (tag === 'select') { // keep the authored selected option
      var sel = node.querySelector('option[selected]');
      if (sel) el.value = sel.value || sel.textContent;
    }
    out.push(el);
  }
  function kids(node, scope, out) {
    for (var c = node.firstChild; c; c = c.nextSibling) build(c, scope, out);
  }

  function boot() {
    var tpl = document.querySelector('x-dc');
    var src = document.querySelector('script[type="text/x-dc"]');
    if (!tpl) return;
    var Component = DCLogic;
    if (src) {
      try { Component = new Function('DCLogic', src.textContent + '\n;return Component;')(DCLogic); }
      catch (e) { console.error('Screen logic failed to load', e); }
    }
    var root = document.createElement('div');
    root.id = 'dc-root';
    tpl.parentNode.insertBefore(root, tpl.nextSibling);
    var comp = new Component({});
    if (!comp.state) comp.state = {};

    function render() {
      // remember scroll positions and typed values so re-renders feel seamless
      var scrolls = [].map.call(root.querySelectorAll('.scroll,.chips'), function (e) { return [e.scrollTop, e.scrollLeft]; });
      var inputs = [].map.call(root.querySelectorAll('input,textarea,select'), function (e) { return e.value; });
      var scope = comp.renderVals() || {};
      var out = [];
      kids(tpl, scope, out);
      root.textContent = '';
      out.forEach(function (n) { root.appendChild(n); });
      [].forEach.call(root.querySelectorAll('.scroll,.chips'), function (e, i) { if (scrolls[i]) { e.scrollTop = scrolls[i][0]; e.scrollLeft = scrolls[i][1]; } });
      [].forEach.call(root.querySelectorAll('input,textarea,select'), function (e, i) { if (inputs[i] != null) e.value = inputs[i]; });
    }
    comp.__render = render;
    render();
    if (comp.componentDidMount) comp.componentDidMount();

    function fit() {
      if (window.innerWidth <= 500) { root.style.transform = ''; return; }
      var s = Math.min(1, (window.innerHeight - 40) / 864);
      root.style.transform = 'scale(' + s + ')';
      root.style.height = (864 * s) + 'px';
    }
    fit();
    window.addEventListener('resize', fit);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
