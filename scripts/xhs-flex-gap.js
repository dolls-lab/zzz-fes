(function () {
  'use strict';
  var flex = document.createElement('div');
  flex.style.cssText = 'position:absolute;visibility:hidden;display:flex;flex-direction:column;row-gap:1px;left:-9999px;top:-9999px';
  flex.appendChild(document.createElement('div'));
  flex.appendChild(document.createElement('div'));
  document.body.appendChild(flex);
  var supported = flex.scrollHeight === 1;
  flex.parentNode.removeChild(flex);
  document.documentElement.classList.add(supported ? 'supports-flex-gap' : 'no-flex-gap');
  window.FESRefreshFlexGap = function () {};
  if (supported) return;

  // Only selectors that actually declare gap are queried. Styles remain in their
  // original media contexts; computed display prevents margins on Grid variants.
  var selectors = [];
  function collect(rules) {
    if (!rules) return;
    for (var i = 0; i < rules.length; i += 1) {
      var rule = rules[i];
      if (rule.selectorText && rule.style && rule.style.getPropertyValue('--fes-gap-managed').trim() === '1') selectors.push(rule.selectorText);
      if (rule.cssRules) collect(rule.cssRules);
    }
  }
  for (var sheetIndex = 0; sheetIndex < document.styleSheets.length; sheetIndex += 1) {
    try { collect(document.styleSheets[sheetIndex].cssRules); } catch (_) { /* The upload uses only local readable stylesheets. */ }
  }
  selectors = selectors.filter(function (value, index, values) { return values.indexOf(value) === index; });
  if (!selectors.length) return;
  var selector = selectors.join(',');
  var adjusted = [], pending = false, pendingScope = null;
  function inside(scope, element) { return scope === document || scope === element || scope.contains(element); }
  function restore(scope) {
    adjusted = adjusted.filter(function (entry) {
      if (!document.documentElement.contains(entry.element) || inside(scope, entry.element)) {
        if (entry.value) entry.element.style.setProperty(entry.property, entry.value, entry.priority);
        else entry.element.style.removeProperty(entry.property);
        return false;
      }
      return true;
    });
  }
  function spacing(child, side, gap, computed) {
    if (!gap || /^0(?:px|rem|em|%)?$/.test(gap) || computed.getPropertyValue('--fes-margin-' + side + '-auto').trim() === '1') return;
    var property = 'margin-' + side;
    var margin = computed.getPropertyValue(property);
    if (margin === 'auto') return;
    adjusted.push({ element: child, property: property, value: child.style.getPropertyValue(property), priority: child.style.getPropertyPriority(property) });
    child.style.setProperty(property, 'calc(' + (margin || '0px') + ' + ' + gap + ')');
  }
  function apply(scope) {
    restore(scope);
    var nodes = Array.prototype.slice.call(scope.querySelectorAll(selector));
    if (scope.matches && scope.matches(selector)) nodes.unshift(scope);
    nodes.forEach(function (container) {
      if (!container.getClientRects().length) return;
      var computed = getComputedStyle(container);
      if (computed.display !== 'flex' && computed.display !== 'inline-flex') return;
      var rowGap = computed.getPropertyValue('--fes-gap-row').trim();
      var columnGap = computed.getPropertyValue('--fes-gap-column').trim();
      if (!rowGap || rowGap === 'normal') rowGap = '0px';
      if (!columnGap || columnGap === 'normal') columnGap = '0px';
      var column = computed.flexDirection.indexOf('column') === 0;
      var reverse = computed.flexDirection.indexOf('reverse') !== -1;
      var mainSide = column ? (reverse ? 'top' : 'bottom') : (reverse ? 'left' : 'right');
      var crossSide = column ? 'right' : 'bottom';
      var mainGap = column ? rowGap : columnGap;
      var crossGap = column ? columnGap : rowGap;
      var children = Array.prototype.slice.call(container.children).filter(function (child) {
        var style = getComputedStyle(child);
        return style.display !== 'none' && style.position !== 'absolute' && style.position !== 'fixed';
      });
      children.forEach(function (child, index) {
        var style = getComputedStyle(child);
        if (index < children.length - 1) spacing(child, mainSide, mainGap, style);
        // For wrapping rows, end margins provide a legible baseline without
        // negative container margins that could move card/dialog boundaries.
        if (computed.flexWrap !== 'nowrap') spacing(child, crossSide, crossGap, style);
      });
    });
  }
  window.FESRefreshFlexGap = function (scope) {
    scope = scope && scope.querySelectorAll ? scope : document;
    pendingScope = pendingScope && pendingScope !== scope ? document : scope;
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      var target = pendingScope; pendingScope = null;
      apply(target);
    });
  };
  window.addEventListener('resize', function () { window.FESRefreshFlexGap(); });
  window.FESRefreshFlexGap();
}());
