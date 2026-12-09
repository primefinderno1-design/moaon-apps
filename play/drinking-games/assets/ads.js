const In = {
  lang: void 0,
  message: void 0,
  abortEarly: void 0,
  abortPipeEarly: void 0
};
// @__NO_SIDE_EFFECTS__
function Wt(e) {
  return In;
}
let Oe;
// @__NO_SIDE_EFFECTS__
function On(e) {
  return Oe == null ? void 0 : Oe.get(e);
}
let ge;
// @__NO_SIDE_EFFECTS__
function gn(e) {
  return ge == null ? void 0 : ge.get(e);
}
let me;
// @__NO_SIDE_EFFECTS__
function mn(e, t) {
  var r;
  return (r = me == null ? void 0 : me.get(e)) == null ? void 0 : r.get(t);
}
// @__NO_SIDE_EFFECTS__
function je(e) {
  var r, n, s;
  const t = typeof e;
  return t === "string" ? `"${e}"` : t === "number" || t === "bigint" || t === "boolean" ? `${e}` : t === "object" || t === "function" ? (s = e && ((n = (r = Object.getPrototypeOf(e)) == null ? void 0 : r.constructor) == null ? void 0 : n.name)) != null ? s : "null" : t;
}
function B(e, t, r, n, s) {
  var h, R, D, G, f, v, y, w;
  const c = s && "input" in s ? s.input : r.value, o = (R = (h = s == null ? void 0 : s.expected) != null ? h : e.expects) != null ? R : null, l = (D = s == null ? void 0 : s.received) != null ? D : /* @__PURE__ */ je(c), a = {
    kind: e.kind,
    type: e.type,
    input: c,
    expected: o,
    received: l,
    message: `Invalid ${t}: ${o ? `Expected ${o} but r` : "R"}eceived ${l}`,
    requirement: e.requirement,
    path: s == null ? void 0 : s.path,
    issues: s == null ? void 0 : s.issues,
    lang: n.lang,
    abortEarly: n.abortEarly,
    abortPipeEarly: n.abortPipeEarly
  }, u = e.kind === "schema", i = (w = (y = (v = (f = (G = s == null ? void 0 : s.message) != null ? G : e.message) != null ? f : /* @__PURE__ */ mn(e.reference, a.lang)) != null ? v : u ? /* @__PURE__ */ gn(a.lang) : null) != null ? y : n.message) != null ? w : /* @__PURE__ */ On(a.lang);
  i !== void 0 && (a.message = typeof i == "function" ? i(a) : i), u && (r.typed = !1), r.issues ? r.issues.push(a) : r.issues = [a];
}
// @__NO_SIDE_EFFECTS__
function _n(e, t) {
  return e === t || Number.isNaN(e) && Number.isNaN(t);
}
// @__NO_SIDE_EFFECTS__
function Rn(e, t) {
  return Object.prototype.hasOwnProperty.call(e, t) && t !== "__proto__" && t !== "prototype" && t !== "constructor";
}
// @__NO_SIDE_EFFECTS__
function Nn(e, t) {
  var n;
  const r = [...new Set(e)];
  return r.length > 1 ? `(${r.join(` ${t} `)})` : (n = r[0]) != null ? n : "never";
}
function x(e) {
  return e["~standard"] = {
    version: 1,
    vendor: "valibot",
    validate: (t) => e["~run"]({ value: t }, /* @__PURE__ */ Wt())
  }, e;
}
// @__NO_SIDE_EFFECTS__
function Xt(e, t, r) {
  return typeof e.fallback == "function" ? e.fallback(t, r) : e.fallback;
}
// @__NO_SIDE_EFFECTS__
function Ge(e, t, r) {
  return typeof e.default == "function" ? e.default(t, r) : e.default;
}
// @__NO_SIDE_EFFECTS__
function Kt(e, t) {
  return x({
    kind: "schema",
    type: "literal",
    reference: Kt,
    expects: /* @__PURE__ */ je(e),
    async: !1,
    literal: e,
    message: t,
    "~run"(r, n) {
      return /* @__PURE__ */ _n(r.value, this.literal) ? r.typed = !0 : B(this, "type", r, n), r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function qt(e, t) {
  return x({
    kind: "schema",
    type: "loose_object",
    reference: qt,
    expects: "Object",
    async: !1,
    entries: e,
    message: t,
    "~run"(r, n) {
      var c;
      const s = r.value;
      if (s && typeof s == "object") {
        r.typed = !0, r.value = {};
        for (const o in this.entries) {
          const l = this.entries[o], a = o in s;
          if (a || (l.type === "exact_optional" || l.type === "optional" || l.type === "nullish") && l.default !== void 0) {
            const u = a ? s[o] : /* @__PURE__ */ Ge(l), i = l["~run"]({ value: u }, n);
            if (i.issues) {
              const h = {
                type: "object",
                origin: "value",
                input: s,
                key: o,
                value: u
              };
              for (const R of i.issues)
                R.path ? R.path.unshift(h) : R.path = [h], (c = r.issues) == null || c.push(R);
              if (r.issues || (r.issues = i.issues), n.abortEarly) {
                r.typed = !1;
                break;
              }
            }
            i.typed || (r.typed = !1), r.value[o] = i.value;
          } else if (l.fallback !== void 0) r.value[o] = /* @__PURE__ */ Xt(l);
          else if (l.type !== "exact_optional" && l.type !== "optional" && l.type !== "nullish" && (B(this, "key", r, n, {
            input: void 0,
            expected: `"${o}"`,
            path: [{
              type: "object",
              origin: "key",
              input: s,
              key: o,
              value: s[o]
            }]
          }), n.abortEarly))
            break;
        }
        if (!r.issues || !n.abortEarly)
          for (const o in s) /* @__PURE__ */ Rn(s, o) && !Object.prototype.hasOwnProperty.call(this.entries, o) && (r.value[o] = s[o]);
      } else B(this, "type", r, n);
      return r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function zt(e, t) {
  return x({
    kind: "schema",
    type: "object",
    reference: zt,
    expects: "Object",
    async: !1,
    entries: e,
    message: t,
    "~run"(r, n) {
      var c;
      const s = r.value;
      if (s && typeof s == "object") {
        r.typed = !0, r.value = {};
        for (const o in this.entries) {
          const l = this.entries[o], a = o in s;
          if (a || (l.type === "exact_optional" || l.type === "optional" || l.type === "nullish") && l.default !== void 0) {
            const u = a ? s[o] : /* @__PURE__ */ Ge(l), i = l["~run"]({ value: u }, n);
            if (i.issues) {
              const h = {
                type: "object",
                origin: "value",
                input: s,
                key: o,
                value: u
              };
              for (const R of i.issues)
                R.path ? R.path.unshift(h) : R.path = [h], (c = r.issues) == null || c.push(R);
              if (r.issues || (r.issues = i.issues), n.abortEarly) {
                r.typed = !1;
                break;
              }
            }
            i.typed || (r.typed = !1), r.value[o] = i.value;
          } else if (l.fallback !== void 0) r.value[o] = /* @__PURE__ */ Xt(l);
          else if (l.type !== "exact_optional" && l.type !== "optional" && l.type !== "nullish" && (B(this, "key", r, n, {
            input: void 0,
            expected: `"${o}"`,
            path: [{
              type: "object",
              origin: "key",
              input: s,
              key: o,
              value: s[o]
            }]
          }), n.abortEarly))
            break;
        }
      } else B(this, "type", r, n);
      return r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function ke(e, t) {
  return x({
    kind: "schema",
    type: "optional",
    reference: ke,
    expects: `(${e.expects} | undefined)`,
    async: !1,
    wrapped: e,
    default: t,
    "~run"(r, n) {
      return r.value === void 0 && (this.default !== void 0 && (r.value = /* @__PURE__ */ Ge(this, r, n)), r.value === void 0) ? (r.typed = !0, r) : this.wrapped["~run"](r, n);
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Yt(e, t) {
  return x({
    kind: "schema",
    type: "picklist",
    reference: Yt,
    expects: /* @__PURE__ */ Nn(e.map(je), "|"),
    async: !1,
    options: e,
    message: t,
    "~run"(r, n) {
      return this.options.includes(r.value) ? r.typed = !0 : B(this, "type", r, n), r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Z(e) {
  return x({
    kind: "schema",
    type: "string",
    reference: Z,
    expects: "string",
    async: !1,
    message: e,
    "~run"(t, r) {
      return typeof t.value == "string" ? t.typed = !0 : B(this, "type", t, r), t;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Jt() {
  return x({
    kind: "schema",
    type: "unknown",
    reference: Jt,
    expects: "unknown",
    async: !1,
    "~run"(e) {
      return e.typed = !0, e;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Zt(e, t, r) {
  const n = e["~run"]({ value: t }, /* @__PURE__ */ Wt());
  return {
    typed: n.typed,
    success: !n.issues,
    output: n.value,
    issues: n.issues
  };
}
var Qt = class extends Error {
  constructor(e) {
    super(`An error occurred in the native bridge: ${e}`), this.name = "NativeMethodError";
  }
};
const An = (e, t = Error) => {
  const r = typeof e == "string" ? JSON.parse(e) : e;
  if (r != null && r.__isError) {
    const n = new t(r.message);
    return n.name = r.name, n.stack = r.stack, n;
  }
  return e;
}, er = (e, t, ...r) => {
  if (t)
    try {
      t(...r);
    } catch (n) {
      console.error(`[WebViewBridge] \`${e}\` threw:`, n);
    }
}, vn = () => ({
  events: {},
  emit(e, ...t) {
    const r = this.events[e] || [];
    for (let n = 0, s = r.length; n < s; n++) r[n](...t);
  },
  on(e, t) {
    if (!this.events[e]) this.events[e] = [t];
    else {
      var r;
      (r = this.events[e]) === null || r === void 0 || r.push(t);
    }
    return () => {
      var n;
      const s = (n = this.events[e]) === null || n === void 0 ? void 0 : n.filter((c) => t !== c);
      s && s.length > 0 ? this.events[e] = s : delete this.events[e];
    };
  }
}), yn = ({ emitter: e, evaluate: t, eventId: r, failHandler: n = !1, methodName: s, onFallback: c }) => new Promise((o, l) => {
  const a = e.on(`${s}-${r}`, (u, i) => {
    a(), i ? n instanceof Qt ? (er("onFallback", c), l(An(i))) : n instanceof Error ? l(n) : o(void 0) : o(u);
  });
  t();
}), Pn = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", bn = 21, tr = (e = bn) => Array.from({ length: e }, () => Pn[Math.floor(Math.random() * 62)]).join(""), ye = (e, t) => {
  if (e === t) return !0;
  if (e && t && typeof e == "object" && typeof t == "object") {
    const r = Array.isArray(e), n = Array.isArray(t);
    let s, c, o;
    if (r && n) {
      if (c = e.length, c !== t.length) return !1;
      for (s = c; s-- !== 0; ) if (!ye(e[s], t[s])) return !1;
      return !0;
    }
    if (r !== n) return !1;
    const l = Object.keys(e);
    if (c = l.length, c !== Object.keys(t).length) return !1;
    for (s = c; s-- !== 0; ) if (!Object.prototype.hasOwnProperty.call(t, l[s])) return !1;
    for (s = c; s-- !== 0; )
      if (o = l[s], !ye(e[o], t[o])) return !1;
    return !0;
  }
  return e !== e && t !== t;
}, Tn = (e) => {
  for (const t of Object.keys(e)) e[t] === void 0 && delete e[t];
  return e;
}, wn = (e, t) => `${e}-${t}:ack`;
var ot = class extends Error {
  constructor(e) {
    super(`Method ${e} is not defined`), this.name = "MethodNotFoundError";
  }
};
const $n = () => new Proxy({}, { get: () => () => Promise.resolve() });
function te(e) {
  "@babel/helpers - typeof";
  return te = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(t) {
    return typeof t;
  } : function(t) {
    return t && typeof Symbol == "function" && t.constructor === Symbol && t !== Symbol.prototype ? "symbol" : typeof t;
  }, te(e);
}
function Ln(e, t) {
  if (te(e) != "object" || !e) return e;
  var r;
  if (typeof Symbol != "undefined" && (r = e[Symbol.toPrimitive]) !== void 0) {
    var n = r.call(e, t);
    if (te(n) != "object") return n;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return (t === "string" ? String : Number)(e);
}
function Cn(e) {
  var t = Ln(e, "string");
  return te(t) == "symbol" ? t : t + "";
}
function F(e, t, r) {
  return (t = Cn(t)) in e ? Object.defineProperty(e, t, {
    value: r,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[t] = r, e;
}
function at(e, t) {
  var r = Object.keys(e);
  if (Object.getOwnPropertySymbols) {
    var n = Object.getOwnPropertySymbols(e);
    t && (n = n.filter(function(s) {
      return Object.getOwnPropertyDescriptor(e, s).enumerable;
    })), r.push.apply(r, n);
  }
  return r;
}
function j(e) {
  for (var t = 1; t < arguments.length; t++) {
    var r = arguments[t] != null ? arguments[t] : {};
    t % 2 ? at(Object(r), !0).forEach(function(n) {
      F(e, n, r[n]);
    }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : at(Object(r)).forEach(function(n) {
      Object.defineProperty(e, n, Object.getOwnPropertyDescriptor(r, n));
    });
  }
  return e;
}
const Mn = (e, t = {}) => {
  const r = () => s, n = (u) => {
    const i = j(j({}, s), Tn(u));
    if (ye(s, i)) return;
    const h = s;
    s = i, o(s, h);
  };
  e.on("bridgeStateChange", (u) => {
    n(u);
  });
  let s = j({}, t);
  const c = /* @__PURE__ */ new Set(), o = (u, i) => {
    for (const h of c) h(u, i);
  };
  return {
    store: {
      getState: r,
      subscribe: (u) => (c.add(u), () => c.delete(u))
    },
    merge: (u) => {
      const i = s;
      s = j(j({}, s), u), o(s, i);
    }
  };
}, rr = (e = {}) => {
  const t = e;
  return {
    getState: () => t,
    subscribe: () => () => {
    }
  };
};
var Vn = class {
  constructor(e, t, r, n, s) {
    this._bridgeId = e, this._options = t, this._emitter = r, this._bridgeMethods = n, this._nativeInitialState = s, F(this, "_defaultTimeoutMs", 2e3), F(this, "_isListenerRegistered", !1), F(this, "store", rr()), F(this, "_mergeIntoStore", void 0), F(this, "_nativeBridgeMethodCount", 0), F(this, "loose", $n()), this._hydrate(n, s);
  }
  get isReactNativeWebView() {
    return !!window.ReactNativeWebView;
  }
  /**
  * `true` once native has told this bridge which methods it provides, either
  * through the injected `__bridgeMethods__` or a later "hydrate" event.
  */
  /** @internal */
  get _hasNativeBridgeMethods() {
    return this._nativeBridgeMethodCount > 0;
  }
  get isWebViewBridgeAvailable() {
    return this._bridgeMethods.length > 0;
  }
  isNativeMethodAvailable(e) {
    return typeof e == "string" && this._bridgeMethods.includes(e);
  }
  addEventListener(e, t) {
    return this._emitter.on(`postMessage/${String(e)}`, t);
  }
  /** @internal */
  _postMessage(e, t) {
    var r;
    (r = window.ReactNativeWebView) === null || r === void 0 || r.postMessage(JSON.stringify(t ? {
      type: e,
      body: t,
      bridgeId: this._bridgeId
    } : {
      type: e,
      bridgeId: this._bridgeId
    }));
  }
  _createNativeMethod(e, t, r, n) {
    return (...s) => {
      const c = tr();
      return new Promise((o, l) => {
        let a = !1, u;
        const i = this._emitter.on(wn(e, c), () => {
          i(), clearTimeout(u);
        }), h = () => {
          a = !0, i(), clearTimeout(u);
        };
        r > 0 && (u = setTimeout(() => {
          a || (h(), t ? l(/* @__PURE__ */ new Error("Timeout")) : o(void 0));
        }, r)), yn({
          emitter: this._emitter,
          methodName: e,
          eventId: c,
          evaluate: () => {
            this._postMessage("bridge", {
              method: e,
              eventId: c,
              args: s
            });
          },
          onFallback: () => {
            n == null || n(e, s);
          },
          failHandler: t && new Qt(e)
        }).then((R) => {
          a || (h(), o(R));
        }, (R) => {
          a || (h(), l(R));
        });
      });
    };
  }
  /**
  * A function that sends `methodName` to native, regardless of whether native
  * has announced it or `initialBridge` defines it.
  */
  /** @internal */
  _nativeMethod(e) {
    const { timeout: t = this._defaultTimeoutMs, onFallback: r } = this._options;
    return this._createNativeMethod(e, this._willMethodThrowOnError(e), t, r);
  }
  /** @internal */
  _willMethodThrowOnError(e) {
    const { throwOnError: t } = this._options;
    return t === !0 || Array.isArray(t) && t.includes(e);
  }
  _createLoose(e) {
    const { timeout: t = this._defaultTimeoutMs, onFallback: r } = this._options;
    return new Proxy(e, { get: (n, s) => s in n && !["isWebViewBridgeAvailable", "isNativeMethodAvailable"].includes(s) ? n[s] : this._createNativeMethod(s, this._willMethodThrowOnError(s), t, r) });
  }
  _hydrate(e, t = {}) {
    const { timeout: r = this._defaultTimeoutMs, onFallback: n, initialBridge: s = {} } = this._options, c = Object.entries(s).filter(([u, i]) => typeof i == "function"), o = c.map(([u]) => u);
    Object.defineProperties(this, Object.fromEntries(c.map(([u, i]) => [u, {
      value: i,
      writable: !0
    }]))), this._bridgeMethods = [...e, ...o], this._nativeBridgeMethodCount = e.length, this._nativeInitialState = t;
    const l = e.reduce((u, i) => {
      if (!this.isReactNativeWebView) return u;
      const h = this._createNativeMethod(i, this._willMethodThrowOnError(i), r, n);
      return Object.defineProperty(this, i, {
        value: h,
        writable: !1
      }), Object.assign(u, { [i]: h });
    }, j({}, s));
    this.loose = this._createLoose(l);
    const a = j(j({}, l), t);
    if (this._mergeIntoStore) this._mergeIntoStore(a);
    else {
      const { store: u, merge: i } = Mn(this._emitter, a);
      this.store = u, this._mergeIntoStore = i;
    }
    if (!this._isListenerRegistered) {
      const u = () => {
        document.visibilityState === "visible" && this._postMessage("getBridgeState");
      };
      document.addEventListener("visibilitychange", u), this._isListenerRegistered = !0;
    }
    return this._postMessage("getBridgeState"), !0;
  }
  /**
  * Replay events native injected before any bridge emitter existed (e.g. a
  * "hydrate" that reached the page before `linkBridge()` ran).
  */
  /** @internal */
  _flushBatchedEvents() {
    var e;
    const t = (e = window.nativeBatchedEvents) !== null && e !== void 0 ? e : [];
    window.nativeBatchedEvents = [];
    for (const [r, ...n] of t) this._emitter.emit(r, ...n);
  }
  /**
  * Ask native to send the "hydrate" event to this bridge. Used when the
  * injected `__bridgeMethods__` were not there yet (Android injects them
  * asynchronously). Native versions without support ignore the message.
  */
  /** @internal */
  _requestHydrate() {
    this._postMessage("requestHydrate");
  }
};
const Dn = (e) => e === !0, Un = (e = {
  timeout: 2e3,
  throwOnError: !1,
  debug: !1
}) => {
  var t, r;
  if (typeof window == "undefined") {
    var n;
    const f = (n = e == null ? void 0 : e.initialBridge) !== null && n !== void 0 ? n : {}, v = Object.entries(f).filter(([y, w]) => typeof w == "function").map(([y]) => y);
    return {
      addEventListener: (y, w) => () => {
      },
      loose: {},
      isWebViewBridgeAvailable: v.length > 0,
      isNativeMethodAvailable: (y) => v.includes(y),
      store: rr(e == null ? void 0 : e.initialBridge)
    };
  }
  e.debug && !window.ReactNativeWebView && console.warn("[WebViewBridge] Not in a WebView environment");
  const s = tr(), c = vn();
  window.nativeEmitterMap = j(j({}, window.nativeEmitterMap || {}), {}, { [s]: c }), window.nativeEmitter || (window.nativeEmitter = c);
  const o = (t = window.__bridgeMethods__) !== null && t !== void 0 ? t : [], l = new Vn(s, e, c, o, (r = window.__bridgeInitialState__) !== null && r !== void 0 ? r : {});
  if (o.length === 0) {
    const f = c.on("hydrate", ({ bridgeMethods: v, nativeInitialState: y, initialState: w }) => {
      f(), l._hydrate(v, y != null ? y : w);
    });
  }
  l._flushBatchedEvents(), !l._hasNativeBridgeMethods && l.isReactNativeWebView && l._requestHydrate();
  const { onFallback: a, onReady: u, initialBridge: i } = e, h = (f) => typeof (i == null ? void 0 : i[f]) == "function", R = (f) => {
    if (l._hasNativeBridgeMethods || !l.isReactNativeWebView) return;
    const v = l._nativeMethod(f);
    return (...y) => v(...y).catch((w) => {
      throw Dn(w) ? new ot(f) : w;
    });
  }, D = (f) => (l._postMessage("fallback", { method: f }), l._willMethodThrowOnError(f) ? (...v) => (er("onFallback", a, f, v), Promise.reject(new ot(f))) : (e.debug && console.warn(`[WebViewBridge] ${f} is not defined, using fallback.`), () => Promise.resolve())), G = new Proxy(l, { get: (f, v) => {
    var y;
    if (v in f) {
      if (typeof v == "string" && h(v)) {
        var w;
        return (w = R(v)) !== null && w !== void 0 ? w : Reflect.get(f, v);
      }
      return Reflect.get(f, v);
    }
    if (!(typeof v != "string" || v === "then"))
      return (y = R(v)) !== null && y !== void 0 ? y : D(v);
  } });
  return u == null || u(G), G;
};
var Pe = { exports: {} };
const nr = 256, jn = Number.MAX_SAFE_INTEGER || /* istanbul ignore next */
9007199254740991, Gn = 16, kn = nr - 6, Fn = [
  "	",
  `
`,
  "\v",
  "\f",
  "\r",
  " ",
  " ",
  " ",
  " ",
  " ",
  " ",
  " ",
  " ",
  " ",
  " ",
  " ",
  " ",
  " ",
  " ",
  "\u2028",
  "\u2029",
  " ",
  " ",
  "　",
  "\uFEFF"
];
var Ee = {
  MAX_LENGTH: nr,
  MAX_SAFE_COMPONENT_LENGTH: Gn,
  MAX_SAFE_BUILD_LENGTH: kn,
  MAX_SAFE_INTEGER: jn,
  WHITESPACE_CHARACTERS: Fn,
  FLAG_INCLUDE_PRERELEASE: 1,
  FLAG_LOOSE: 2
};
const Bn = typeof process == "object" && process.env && process.env.NODE_DEBUG && /\bsemver\b/i.test(process.env.NODE_DEBUG) ? (...e) => console.error("SEMVER", ...e) : () => {
};
var he = Bn;
(function(e, t) {
  const {
    MAX_SAFE_COMPONENT_LENGTH: r,
    MAX_SAFE_BUILD_LENGTH: n,
    MAX_LENGTH: s
  } = Ee, c = he;
  t = e.exports = {};
  const o = t.re = [], l = t.safeRe = [], a = t.src = [], u = t.safeSrc = [], i = t.t = {};
  let h = 0;
  const R = "[a-zA-Z0-9-]", D = [
    ["\\s", 1],
    ["\\d", s],
    [R, n]
  ], G = (v) => {
    for (const [y, w] of D)
      v = v.split(`${y}*`).join(`${y}{0,${w}}`).split(`${y}+`).join(`${y}{1,${w}}`);
    return v;
  }, f = (v, y, w) => {
    const q = G(y), k = h++;
    c(v, k, y), i[v] = k, a[k] = y, u[k] = q, o[k] = new RegExp(y, w ? "g" : void 0), l[k] = new RegExp(q, w ? "g" : void 0);
  };
  f("NUMERICIDENTIFIER", "0|[1-9]\\d*"), f("NUMERICIDENTIFIERLOOSE", "\\d+"), f("NONNUMERICIDENTIFIER", `\\d*[a-zA-Z-]${R}*`), f("MAINVERSION", `(${a[i.NUMERICIDENTIFIER]})\\.(${a[i.NUMERICIDENTIFIER]})\\.(${a[i.NUMERICIDENTIFIER]})`), f("MAINVERSIONLOOSE", `(${a[i.NUMERICIDENTIFIERLOOSE]})\\.(${a[i.NUMERICIDENTIFIERLOOSE]})\\.(${a[i.NUMERICIDENTIFIERLOOSE]})`), f("PRERELEASEIDENTIFIER", `(?:${a[i.NONNUMERICIDENTIFIER]}|${a[i.NUMERICIDENTIFIER]})`), f("PRERELEASEIDENTIFIERLOOSE", `(?:${a[i.NONNUMERICIDENTIFIER]}|${a[i.NUMERICIDENTIFIERLOOSE]})`), f("PRERELEASE", `(?:-(${a[i.PRERELEASEIDENTIFIER]}(?:\\.${a[i.PRERELEASEIDENTIFIER]})*))`), f("PRERELEASELOOSE", `(?:-?(${a[i.PRERELEASEIDENTIFIERLOOSE]}(?:\\.${a[i.PRERELEASEIDENTIFIERLOOSE]})*))`), f("BUILDIDENTIFIER", `${R}+`), f("BUILD", `(?:\\+(${a[i.BUILDIDENTIFIER]}(?:\\.${a[i.BUILDIDENTIFIER]})*))`), f("FULLPLAIN", `v?${a[i.MAINVERSION]}${a[i.PRERELEASE]}?${a[i.BUILD]}?`), f("FULL", `^${a[i.FULLPLAIN]}$`), f("LOOSEPLAIN", `[v=\\s]*${a[i.MAINVERSIONLOOSE]}${a[i.PRERELEASELOOSE]}?${a[i.BUILD]}?`), f("LOOSE", `^${a[i.LOOSEPLAIN]}$`), f("GTLT", "((?:<|>)?=?)"), f("XRANGEIDENTIFIERLOOSE", `${a[i.NUMERICIDENTIFIERLOOSE]}|x|X|\\*`), f("XRANGEIDENTIFIER", `${a[i.NUMERICIDENTIFIER]}|x|X|\\*`), f("XRANGEPLAIN", `[v=\\s]*(${a[i.XRANGEIDENTIFIER]})(?:\\.(${a[i.XRANGEIDENTIFIER]})(?:\\.(${a[i.XRANGEIDENTIFIER]})(?:${a[i.PRERELEASE]})?${a[i.BUILD]}?)?)?`), f("XRANGEPLAINLOOSE", `[v=\\s]*(${a[i.XRANGEIDENTIFIERLOOSE]})(?:\\.(${a[i.XRANGEIDENTIFIERLOOSE]})(?:\\.(${a[i.XRANGEIDENTIFIERLOOSE]})(?:${a[i.PRERELEASELOOSE]})?${a[i.BUILD]}?)?)?`), f("XRANGE", `^${a[i.GTLT]}\\s*${a[i.XRANGEPLAIN]}$`), f("XRANGELOOSE", `^${a[i.GTLT]}\\s*${a[i.XRANGEPLAINLOOSE]}$`), f("COERCEPLAIN", `(^|[^\\d])(\\d{1,${r}})(?:\\.(\\d{1,${r}}))?(?:\\.(\\d{1,${r}}))?`), f("COERCE", `${a[i.COERCEPLAIN]}(?:$|[^\\d])`), f("COERCEFULL", a[i.COERCEPLAIN] + `(?:${a[i.PRERELEASE]})?(?:${a[i.BUILD]})?(?:$|[^\\d])`), f("COERCERTL", a[i.COERCE], !0), f("COERCERTLFULL", a[i.COERCEFULL], !0), f("LONETILDE", "(?:~>?)"), f("TILDETRIM", `(\\s*)${a[i.LONETILDE]}\\s+`, !0), t.tildeTrimReplace = "$1~", f("TILDE", `^${a[i.LONETILDE]}${a[i.XRANGEPLAIN]}$`), f("TILDELOOSE", `^${a[i.LONETILDE]}${a[i.XRANGEPLAINLOOSE]}$`), f("LONECARET", "(?:\\^)"), f("CARETTRIM", `(\\s*)${a[i.LONECARET]}\\s+`, !0), t.caretTrimReplace = "$1^", f("CARET", `^${a[i.LONECARET]}${a[i.XRANGEPLAIN]}$`), f("CARETLOOSE", `^${a[i.LONECARET]}${a[i.XRANGEPLAINLOOSE]}$`), f("COMPARATORLOOSE", `^${a[i.GTLT]}\\s*(${a[i.LOOSEPLAIN]})$|^$`), f("COMPARATOR", `^${a[i.GTLT]}\\s*(${a[i.FULLPLAIN]})$|^$`), f("COMPARATORTRIM", `(\\s*)${a[i.GTLT]}\\s*(${a[i.LOOSEPLAIN]}|${a[i.XRANGEPLAIN]})`, !0), t.comparatorTrimReplace = "$1$2$3", f("HYPHENRANGE", `^\\s*(${a[i.XRANGEPLAIN]})\\s+-\\s+(${a[i.XRANGEPLAIN]})\\s*$`), f("HYPHENRANGELOOSE", `^\\s*(${a[i.XRANGEPLAINLOOSE]})\\s+-\\s+(${a[i.XRANGEPLAINLOOSE]})\\s*$`), f("STAR", "(<|>)?=?\\s*\\*"), f("GTE0", "^\\s*>=\\s*0\\.0\\.0\\s*$"), f("GTE0PRE", "^\\s*>=\\s*0\\.0\\.0-0\\s*$");
})(Pe, Pe.exports);
var ne = Pe.exports;
const xn = Object.freeze({ loose: !0 }), Hn = Object.freeze({}), Wn = (e) => e ? typeof e != "object" ? xn : e : Hn;
var Fe = Wn;
const ct = /^[0-9]+$/, Xn = (e, t) => {
  if (typeof e == "number" && typeof t == "number")
    return e === t ? 0 : e < t ? -1 : 1;
  const r = ct.test(e), n = ct.test(t);
  return r && n && (e = +e, t = +t), e === t ? 0 : r && !n ? -1 : n && !r ? 1 : e < t ? -1 : 1;
};
var Kn = {
  compareIdentifiers: Xn
};
const oe = he, { MAX_LENGTH: ut, MAX_SAFE_INTEGER: ae } = Ee, { safeRe: ce, t: ue } = ne, qn = Fe, { compareIdentifiers: be } = Kn, zn = (e, t) => {
  const r = t.split(".");
  if (r.length > e.length)
    return !1;
  for (let n = 0; n < r.length; n++)
    if (be(e[n], r[n]) !== 0)
      return !1;
  return !0;
};
let Yn = class U {
  constructor(t, r) {
    if (r = qn(r), t instanceof U) {
      if (t.loose === !!r.loose && t.includePrerelease === !!r.includePrerelease)
        return t;
      t = t.version;
    } else if (typeof t != "string")
      throw new TypeError(`Invalid version. Must be a string. Got type "${typeof t}".`);
    if (t.length > ut)
      throw new TypeError(
        `version is longer than ${ut} characters`
      );
    oe("SemVer", t, r), this.options = r, this.loose = !!r.loose, this.includePrerelease = !!r.includePrerelease;
    const n = t.trim().match(r.loose ? ce[ue.LOOSE] : ce[ue.FULL]);
    if (!n)
      throw new TypeError(`Invalid Version: ${t}`);
    if (this.raw = t, this.major = +n[1], this.minor = +n[2], this.patch = +n[3], this.major > ae || this.major < 0)
      throw new TypeError("Invalid major version");
    if (this.minor > ae || this.minor < 0)
      throw new TypeError("Invalid minor version");
    if (this.patch > ae || this.patch < 0)
      throw new TypeError("Invalid patch version");
    n[4] ? this.prerelease = n[4].split(".").map((s) => {
      if (/^[0-9]+$/.test(s)) {
        const c = +s;
        if (c >= 0 && c < ae)
          return c;
      }
      return s;
    }) : this.prerelease = [], this.build = n[5] ? n[5].split(".") : [], this.format();
  }
  format() {
    return this.version = `${this.major}.${this.minor}.${this.patch}`, this.prerelease.length && (this.version += `-${this.prerelease.join(".")}`), this.version;
  }
  toString() {
    return this.version;
  }
  compare(t) {
    if (oe("SemVer.compare", this.version, this.options, t), !(t instanceof U)) {
      if (typeof t == "string" && t === this.version)
        return 0;
      t = new U(t, this.options);
    }
    return t.version === this.version ? 0 : this.compareMain(t) || this.comparePre(t);
  }
  compareMain(t) {
    return t instanceof U || (t = new U(t, this.options)), this.major < t.major ? -1 : this.major > t.major ? 1 : this.minor < t.minor ? -1 : this.minor > t.minor ? 1 : this.patch < t.patch ? -1 : this.patch > t.patch ? 1 : 0;
  }
  comparePre(t) {
    if (t instanceof U || (t = new U(t, this.options)), this.prerelease.length && !t.prerelease.length)
      return -1;
    if (!this.prerelease.length && t.prerelease.length)
      return 1;
    if (!this.prerelease.length && !t.prerelease.length)
      return 0;
    let r = 0;
    do {
      const n = this.prerelease[r], s = t.prerelease[r];
      if (oe("prerelease compare", r, n, s), n === void 0 && s === void 0)
        return 0;
      if (s === void 0)
        return 1;
      if (n === void 0)
        return -1;
      if (n === s)
        continue;
      return be(n, s);
    } while (++r);
  }
  compareBuild(t) {
    t instanceof U || (t = new U(t, this.options));
    let r = 0;
    do {
      const n = this.build[r], s = t.build[r];
      if (oe("build compare", r, n, s), n === void 0 && s === void 0)
        return 0;
      if (s === void 0)
        return 1;
      if (n === void 0)
        return -1;
      if (n === s)
        continue;
      return be(n, s);
    } while (++r);
  }
  // preminor will bump the version up to the next minor release, and immediately
  // down to pre-release. premajor and prepatch work the same way.
  inc(t, r, n) {
    if (t.startsWith("pre")) {
      if (!r && n === !1)
        throw new Error("invalid increment argument: identifier is empty");
      if (r) {
        const s = `-${r}`.match(this.options.loose ? ce[ue.PRERELEASELOOSE] : ce[ue.PRERELEASE]);
        if (!s || s[1] !== r)
          throw new Error(`invalid identifier: ${r}`);
      }
    }
    switch (t) {
      case "premajor":
        this.prerelease.length = 0, this.patch = 0, this.minor = 0, this.major++, this.inc("pre", r, n);
        break;
      case "preminor":
        this.prerelease.length = 0, this.patch = 0, this.minor++, this.inc("pre", r, n);
        break;
      case "prepatch":
        this.prerelease.length = 0, this.inc("patch", r, n), this.inc("pre", r, n);
        break;
      case "prerelease":
        this.prerelease.length === 0 && this.inc("patch", r, n), this.inc("pre", r, n);
        break;
      case "release":
        if (this.prerelease.length === 0)
          throw new Error(`version ${this.raw} is not a prerelease`);
        this.prerelease.length = 0;
        break;
      case "major":
        (this.minor !== 0 || this.patch !== 0 || this.prerelease.length === 0) && this.major++, this.minor = 0, this.patch = 0, this.prerelease = [];
        break;
      case "minor":
        (this.patch !== 0 || this.prerelease.length === 0) && this.minor++, this.patch = 0, this.prerelease = [];
        break;
      case "patch":
        this.prerelease.length === 0 && this.patch++, this.prerelease = [];
        break;
      case "pre": {
        const s = Number(n) ? 1 : 0;
        if (this.prerelease.length === 0)
          this.prerelease = [s];
        else {
          let c = this.prerelease.length;
          for (; --c >= 0; )
            typeof this.prerelease[c] == "number" && (this.prerelease[c]++, c = -2);
          if (c === -1) {
            if (r === this.prerelease.join(".") && n === !1)
              throw new Error("invalid increment argument: identifier already exists");
            this.prerelease.push(s);
          }
        }
        if (r) {
          let c = [r, s];
          if (n === !1 && (c = [r]), zn(this.prerelease, r)) {
            const o = this.prerelease[r.split(".").length];
            isNaN(o) && (this.prerelease = c);
          } else
            this.prerelease = c;
        }
        break;
      }
      default:
        throw new Error(`invalid increment argument: ${t}`);
    }
    return this.raw = this.format(), this.build.length && (this.raw += `+${this.build.join(".")}`), this;
  }
};
var se = Yn;
const lt = se, Jn = (e, t, r = !1) => {
  if (e instanceof lt)
    return e;
  try {
    return new lt(e, t);
  } catch (n) {
    if (!r)
      return null;
    throw n;
  }
};
var Zn = Jn;
const dt = se, Qn = (e, t, r) => new dt(e, r).compare(new dt(t, r));
var X = Qn;
const es = X, ts = (e, t, r) => es(e, t, r) > 0;
var rs = ts;
const ns = X, ss = (e, t, r) => ns(e, t, r) < 0;
var is = ss;
const os = X, as = (e, t, r) => os(e, t, r) === 0;
var cs = as;
const us = X, ls = (e, t, r) => us(e, t, r) !== 0;
var ds = ls;
const ps = X, fs = (e, t, r) => ps(e, t, r) >= 0;
var sr = fs;
const Es = X, hs = (e, t, r) => Es(e, t, r) <= 0;
var Ss = hs;
const Is = cs, Os = ds, gs = rs, ms = sr, _s = is, Rs = Ss, Ns = (e, t, r, n) => {
  switch (t) {
    case "===":
      return typeof e == "object" && (e = e.version), typeof r == "object" && (r = r.version), e === r;
    case "!==":
      return typeof e == "object" && (e = e.version), typeof r == "object" && (r = r.version), e !== r;
    case "":
    case "=":
    case "==":
      return Is(e, r, n);
    case "!=":
      return Os(e, r, n);
    case ">":
      return gs(e, r, n);
    case ">=":
      return ms(e, r, n);
    case "<":
      return _s(e, r, n);
    case "<=":
      return Rs(e, r, n);
    default:
      throw new TypeError(`Invalid operator: ${t}`);
  }
};
var As = Ns;
const vs = se, ys = Zn, { safeRe: le, t: de } = ne, Ps = (e, t) => {
  if (e instanceof vs)
    return e;
  if (typeof e == "number" && (e = String(e)), typeof e != "string")
    return null;
  t = t || {};
  let r = null;
  if (!t.rtl)
    r = e.match(t.includePrerelease ? le[de.COERCEFULL] : le[de.COERCE]);
  else {
    const a = t.includePrerelease ? le[de.COERCERTLFULL] : le[de.COERCERTL];
    let u;
    for (; (u = a.exec(e)) && (!r || r.index + r[0].length !== e.length); )
      (!r || u.index + u[0].length !== r.index + r[0].length) && (r = u), a.lastIndex = u.index + u[1].length + u[2].length;
    a.lastIndex = -1;
  }
  if (r === null)
    return null;
  const n = r[2], s = r[3] || "0", c = r[4] || "0", o = t.includePrerelease && r[5] ? `-${r[5]}` : "", l = t.includePrerelease && r[6] ? `+${r[6]}` : "";
  return ys(`${n}.${s}.${c}${o}${l}`, t);
};
var bs = Ps;
class Ts {
  constructor() {
    this.max = 1e3, this.map = /* @__PURE__ */ new Map();
  }
  get(t) {
    const r = this.map.get(t);
    if (r !== void 0)
      return this.map.delete(t), this.map.set(t, r), r;
  }
  delete(t) {
    return this.map.delete(t);
  }
  set(t, r) {
    if (!this.delete(t) && r !== void 0) {
      if (this.map.size >= this.max) {
        const s = this.map.keys().next().value;
        this.delete(s);
      }
      this.map.set(t, r);
    }
    return this;
  }
}
var ws = Ts;
const {
  MAX_LENGTH: Te,
  MAX_SAFE_BUILD_LENGTH: ir,
  WHITESPACE_CHARACTERS: $s
} = Ee, or = new Uint8Array(65536);
for (const e of $s)
  or[e.charCodeAt(0)] = 1;
const we = (e) => e !== void 0 && or[e.charCodeAt(0)] === 1, pt = (e) => e === "v" || e === "=" || we(e), re = (e) => e !== void 0 && e >= "0" && e <= "9", ar = (e) => e !== void 0 && (e >= "a" && e <= "z" || e >= "A" && e <= "Z"), cr = (e) => re(e) || ar(e) || e === "-", $e = (e) => re(e) || e === "x" || e === "X" || e === "*", ur = (e, t, r, n) => {
  if (!re(e[t]))
    return t;
  if (t >= n.start && t < n.end)
    return Math.min(t + r, n.end);
  if (t >= n.previousStart && t < n.previousEnd)
    return Math.min(t + r, n.previousEnd);
  let s = t + 1;
  for (; re(e[s]); )
    s++;
  return n.previousStart = n.start, n.previousEnd = n.end, n.start = t, n.end = s, Math.min(t + r, s);
}, Be = (e, t, r, n) => !r && e[t] === "0" ? t + 1 : ur(e, t, r ? Te : Te + 1, n), _e = (e, t, r, n) => {
  const s = ur(e, t, Te, n);
  if (ar(e[s]) || e[s] === "-") {
    let c = s + 1;
    const o = c + ir;
    for (; c < o && cr(e[c]); )
      c++;
    return c;
  }
  return Be(e, t, r, n);
}, lr = (e, t, r, n) => {
  const s = e[t] === "-";
  if (!r && !s)
    return t;
  const c = t + (s ? 1 : 0);
  let o = _e(e, c, r, n);
  if (o === c) {
    if (!r || !s)
      return t;
    o = _e(e, t, r, n);
  }
  for (; e[o] === "."; ) {
    const l = _e(e, o + 1, r, n);
    if (l === o + 1)
      break;
    o = l;
  }
  return o;
}, ft = (e, t) => {
  let r = t;
  for (; r - t < ir && cr(e[r]); )
    r++;
  return r;
}, dr = (e, t) => {
  if (e[t] !== "+")
    return t;
  let r = ft(e, t + 1);
  if (r === t + 1)
    return t;
  for (; e[r] === "."; ) {
    const n = ft(e, r + 1);
    if (n === r + 1)
      break;
    r = n;
  }
  return r;
}, Ls = (e, t, r) => {
  let n = t;
  for (let c = 0; c < 3; c++) {
    const o = Be(e, n, !0, r);
    if (o === n)
      return t;
    if (n = o, c < 2) {
      if (e[n] !== ".")
        return t;
      n++;
    }
  }
  const s = lr(e, n, !0, r);
  return dr(e, s);
}, Et = (e, t, r) => re(e[t]) ? Be(e, t, !1, r) : $e(e[t]) ? t + 1 : t, Cs = (e, t, r) => {
  let n = Et(e, t, r);
  for (let c = 0; c < 2; c++) {
    if (e[n] !== ".")
      return n;
    const o = Et(e, n + 1, r);
    if (o === n + 1)
      return n;
    n = o;
  }
  const s = lr(e, n, !1, r);
  return dr(e, s);
}, Ms = (e, t, r) => {
  const n = Ls(e, t, r);
  return n !== t ? n : Cs(e, t, r);
}, Vs = (e, t) => {
  let r = t;
  return we(e[r]) && r++, (e[r] === "<" || e[r] === ">") && r++, e[r] === "=" && r++, we(e[r]) ? r : -1;
}, Ds = (e) => {
  let t = "", r = 0, n = 0;
  const s = { start: -1, end: -1, previousStart: -1, previousEnd: -1 };
  for (; n < e.length; ) {
    const c = n;
    if (e[n] === "<" || e[n] === ">")
      n++;
    else if (!pt(e[n]) && !$e(e[n])) {
      n++;
      continue;
    }
    for (; n < e.length && pt(e[n]); )
      n++;
    if (!$e(e[n]))
      continue;
    const o = Vs(e, c);
    o !== -1 && (t += e.slice(r, o), r = o + 1), n = Ms(e, n, s);
  }
  return t + e.slice(r);
};
var Us = Ds, Re, ht;
function V() {
  if (ht) return Re;
  ht = 1;
  const e = /\s+/g;
  class t {
    constructor(d, O) {
      if (O = s(O), d instanceof t)
        return d.loose === !!O.loose && d.includePrerelease === !!O.includePrerelease ? d : new t(d.raw, O);
      if (d instanceof c)
        return this.raw = d.value, this.set = [[d]], this.formatted = void 0, this;
      if (this.options = O, this.loose = !!O.loose, this.includePrerelease = !!O.includePrerelease, this.raw = d.trim().replace(e, " "), this.set = this.raw.split("||").map((I) => this.parseRange(I.trim())).filter((I) => I.length), !this.set.length)
        throw new TypeError(`Invalid SemVer Range: ${this.raw}`);
      if (this.set.length > 1) {
        const I = this.set[0];
        if (this.set = this.set.filter((_) => !y(_[0])), this.set.length === 0)
          this.set = [I];
        else if (this.set.length > 1) {
          for (const _ of this.set)
            if (_.length === 1 && w(_[0])) {
              this.set = [_];
              break;
            }
        }
      }
      this.formatted = void 0;
    }
    get range() {
      if (this.formatted === void 0) {
        this.formatted = "";
        for (let d = 0; d < this.set.length; d++) {
          d > 0 && (this.formatted += "||");
          const O = this.set[d];
          for (let I = 0; I < O.length; I++)
            I > 0 && (this.formatted += " "), this.formatted += O[I].toString().trim();
        }
      }
      return this.formatted;
    }
    format() {
      return this.range;
    }
    toString() {
      return this.range;
    }
    parseRange(d) {
      d = d.replace(v, "");
      const I = ((this.options.includePrerelease && G) | (this.options.loose && f)) + ":" + d, _ = n.get(I);
      if (_)
        return _;
      const S = this.options.loose, g = S ? u[h.HYPHENRANGELOOSE] : u[h.HYPHENRANGE];
      d = d.replace(g, hn(this.options.includePrerelease)), o("hyphen replace", d), d = a(d), o("comparator trim", d), d = d.replace(u[h.TILDETRIM], R), o("tilde trim", d), d = d.replace(u[h.CARETTRIM], D), o("caret trim", d);
      let b = d.split(" ").map(($) => k($, this.options)).join(" ").split(/\s+/).map(($) => En($, this.options));
      S && (b = b.filter(($) => (o("loose invalid filter", $, this.options), !!$.match(u[h.COMPARATORLOOSE])))), o("range list", b);
      const N = /* @__PURE__ */ new Map(), P = b.map(($) => new c($, this.options));
      for (const $ of P) {
        if (y($))
          return [$];
        N.set($.value, $);
      }
      N.size > 1 && N.has("") && N.delete("");
      const M = [...N.values()];
      return n.set(I, M), M;
    }
    intersects(d, O) {
      if (!(d instanceof t))
        throw new TypeError("a Range is required");
      return this.set.some((I) => q(I, O) && d.set.some((_) => q(_, O) && I.every((S) => _.every((g) => S.intersects(g, O)))));
    }
    // if ANY of the sets match ALL of its comparators, then pass
    test(d) {
      if (!d)
        return !1;
      if (typeof d == "string")
        try {
          d = new l(d, this.options);
        } catch {
          return !1;
        }
      for (let O = 0; O < this.set.length; O++)
        if (Sn(this.set[O], d, this.options))
          return !0;
      return !1;
    }
  }
  Re = t;
  const r = ws, n = new r(), s = Fe, c = Se(), o = he, l = se, a = Us, {
    safeRe: u,
    src: i,
    t: h,
    tildeTrimReplace: R,
    caretTrimReplace: D
  } = ne, { FLAG_INCLUDE_PRERELEASE: G, FLAG_LOOSE: f } = Ee, v = new RegExp(i[h.BUILD], "g"), y = (E) => E.value === "<0.0.0-0", w = (E) => E.value === "", q = (E, d) => {
    let O = !0;
    const I = E.slice();
    let _ = I.pop();
    for (; O && I.length; )
      O = I.every((S) => _.intersects(S, d)), _ = I.pop();
    return O;
  }, k = (E, d) => (E = E.replace(u[h.BUILD], ""), o("comp", E, d), E = un(E, d), o("caret", E), E = an(E, d), o("tildes", E), E = dn(E, d), o("xrange", E), E = fn(E, d), o("stars", E), E), L = (E) => !E || E.toLowerCase() === "x" || E === "*", on = (E, d, O) => L(E) && !L(d) || L(d) && O && !L(O), an = (E, d) => E.trim().split(/\s+/).map((O) => cn(O, d)).join(" "), cn = (E, d) => {
    const O = d.loose ? u[h.TILDELOOSE] : u[h.TILDE], I = d.includePrerelease ? "-0" : "";
    return E.replace(O, (_, S, g, b, N) => {
      o("tilde", E, _, S, g, b, N);
      let P;
      return L(S) ? P = "" : L(g) ? P = `>=${S}.0.0${I} <${+S + 1}.0.0-0` : L(b) ? P = `>=${S}.${g}.0${I} <${S}.${+g + 1}.0-0` : N ? (o("replaceTilde pr", N), P = `>=${S}.${g}.${b}-${N} <${S}.${+g + 1}.0-0`) : P = `>=${S}.${g}.${b} <${S}.${+g + 1}.0-0`, o("tilde return", P), P;
    });
  }, un = (E, d) => E.trim().split(/\s+/).map((O) => ln(O, d)).join(" "), ln = (E, d) => {
    o("caret", E, d);
    const O = d.loose ? u[h.CARETLOOSE] : u[h.CARET], I = d.includePrerelease ? "-0" : "";
    return E.replace(O, (_, S, g, b, N) => {
      o("caret", E, _, S, g, b, N);
      let P;
      return L(S) ? P = "" : L(g) ? P = `>=${S}.0.0${I} <${+S + 1}.0.0-0` : L(b) ? S === "0" ? P = `>=${S}.${g}.0${I} <${S}.${+g + 1}.0-0` : P = `>=${S}.${g}.0${I} <${+S + 1}.0.0-0` : N ? (o("replaceCaret pr", N), S === "0" ? g === "0" ? P = `>=${S}.${g}.${b}-${N} <${S}.${g}.${+b + 1}-0` : P = `>=${S}.${g}.${b}-${N} <${S}.${+g + 1}.0-0` : P = `>=${S}.${g}.${b}-${N} <${+S + 1}.0.0-0`) : (o("no pr"), S === "0" ? g === "0" ? P = `>=${S}.${g}.${b} <${S}.${g}.${+b + 1}-0` : P = `>=${S}.${g}.${b} <${S}.${+g + 1}.0-0` : P = `>=${S}.${g}.${b} <${+S + 1}.0.0-0`), o("caret return", P), P;
    });
  }, dn = (E, d) => (o("replaceXRanges", E, d), E.split(/\s+/).map((O) => pn(O, d)).join(" ")), pn = (E, d) => {
    E = E.trim();
    const O = d.loose ? u[h.XRANGELOOSE] : u[h.XRANGE];
    return E.replace(O, (I, _, S, g, b, N) => {
      if (o("xRange", E, I, _, S, g, b, N), on(S, g, b))
        return E;
      const P = L(S), M = P || L(g), $ = M || L(b), z = $;
      return _ === "=" && z && (_ = ""), N = d.includePrerelease ? "-0" : "", P ? _ === ">" || _ === "<" ? I = "<0.0.0-0" : I = "*" : _ && z ? (M && (g = 0), b = 0, _ === ">" ? (_ = ">=", M ? (S = +S + 1, g = 0, b = 0) : (g = +g + 1, b = 0)) : _ === "<=" && (_ = "<", M ? S = +S + 1 : g = +g + 1), _ === "<" && (N = "-0"), I = `${_ + S}.${g}.${b}${N}`) : M ? I = `>=${S}.0.0${N} <${+S + 1}.0.0-0` : $ && (I = `>=${S}.${g}.0${N} <${S}.${+g + 1}.0-0`), o("xRange return", I), I;
    });
  }, fn = (E, d) => (o("replaceStars", E, d), E.trim().replace(u[h.STAR], "")), En = (E, d) => (o("replaceGTE0", E, d), E.trim().replace(u[d.includePrerelease ? h.GTE0PRE : h.GTE0], "")), hn = (E) => (d, O, I, _, S, g, b, N, P, M, $, z) => (L(I) ? O = "" : L(_) ? O = `>=${I}.0.0${E ? "-0" : ""}` : L(S) ? O = `>=${I}.${_}.0${E ? "-0" : ""}` : g ? O = `>=${O}` : O = `>=${O}${E ? "-0" : ""}`, L(P) ? N = "" : L(M) ? N = `<${+P + 1}.0.0-0` : L($) ? N = `<${P}.${+M + 1}.0-0` : z ? N = `<=${P}.${M}.${$}-${z}` : E ? N = `<${P}.${M}.${+$ + 1}-0` : N = `<=${N}`, `${O} ${N}`.trim()), Sn = (E, d, O) => {
    for (let I = 0; I < E.length; I++)
      if (!E[I].test(d))
        return !1;
    if (d.prerelease.length && !O.includePrerelease) {
      for (let I = 0; I < E.length; I++)
        if (o(E[I].semver), E[I].semver !== c.ANY && E[I].semver.prerelease.length > 0) {
          const _ = E[I].semver;
          if (_.major === d.major && _.minor === d.minor && _.patch === d.patch)
            return !0;
        }
      return !1;
    }
    return !0;
  };
  return Re;
}
var Ne, St;
function Se() {
  if (St) return Ne;
  St = 1;
  const e = Symbol("SemVer ANY");
  class t {
    static get ANY() {
      return e;
    }
    constructor(i, h) {
      if (h = r(h), i instanceof t) {
        if (i.loose === !!h.loose)
          return i;
        i = i.value;
      }
      i = i.trim().split(/\s+/).join(" "), o("comparator", i, h), this.options = h, this.loose = !!h.loose, this.parse(i), this.semver === e ? this.value = "" : this.value = this.operator + this.semver.version, o("comp", this);
    }
    parse(i) {
      const h = this.options.loose ? n[s.COMPARATORLOOSE] : n[s.COMPARATOR], R = i.match(h);
      if (!R)
        throw new TypeError(`Invalid comparator: ${i}`);
      this.operator = R[1] !== void 0 ? R[1] : "", this.operator === "=" && (this.operator = ""), R[2] ? this.semver = new l(R[2], this.options.loose) : this.semver = e;
    }
    toString() {
      return this.value;
    }
    test(i) {
      if (o("Comparator.test", i, this.options.loose), this.semver === e || i === e)
        return !0;
      if (typeof i == "string")
        try {
          i = new l(i, this.options);
        } catch {
          return !1;
        }
      return c(i, this.operator, this.semver, this.options);
    }
    intersects(i, h) {
      if (!(i instanceof t))
        throw new TypeError("a Comparator is required");
      return this.operator === "" ? this.value === "" ? !0 : new a(i.value, h).test(this.value) : i.operator === "" ? i.value === "" ? !0 : new a(this.value, h).test(i.semver) : (h = r(h), h.includePrerelease && (this.value === "<0.0.0-0" || i.value === "<0.0.0-0") || !h.includePrerelease && (this.value.startsWith("<0.0.0") || i.value.startsWith("<0.0.0")) ? !1 : !!(this.operator.startsWith(">") && i.operator.startsWith(">") || this.operator.startsWith("<") && i.operator.startsWith("<") || this.semver.version === i.semver.version && this.operator.includes("=") && i.operator.includes("=") || c(this.semver, "<", i.semver, h) && this.operator.startsWith(">") && i.operator.startsWith("<") || c(this.semver, ">", i.semver, h) && this.operator.startsWith("<") && i.operator.startsWith(">")));
    }
  }
  Ne = t;
  const r = Fe, { safeRe: n, t: s } = ne, c = As, o = he, l = se, a = V();
  return Ne;
}
V();
V();
V();
V();
V();
V();
const js = Se(), { ANY: wo } = js;
V();
V();
V();
const xe = Se(), { ANY: $o } = xe;
new xe(">=0.0.0-0");
new xe(">=0.0.0");
const Ae = ne, Gs = sr, ks = bs;
Se();
V();
var It = {
  gte: Gs,
  coerce: ks,
  re: Ae.re,
  src: Ae.src,
  tokens: Ae.t
};
function m(e) {
  return window.__appsInTossConstants[e];
}
const Fs = /* @__PURE__ */ qt({
  __instanceof: /* @__PURE__ */ Kt("Error"),
  name: /* @__PURE__ */ Z(),
  message: /* @__PURE__ */ Z(),
  stack: /* @__PURE__ */ ke(/* @__PURE__ */ Z())
});
function pr(e) {
  const t = /* @__PURE__ */ Zt(Fs, e);
  if (!t.success) return e;
  const { __instanceof: r, name: n, message: s, stack: c, ...o } = t.output, l = new Error(s);
  return l.name = n, l.stack = c, Object.entries(o).forEach(([a, u]) => {
    l[a] = u;
  }), l;
}
function fr(e) {
  const t = pr(e);
  if (t !== e) throw t;
  return e;
}
function Bs() {
  return Un({
    timeout: 0,
    throwOnError: !0
  });
}
let pe = null;
function He() {
  return pe != null || (pe = Bs()), pe;
}
function Er() {
  if (typeof window == "undefined" || window.ReactNativeWebView == null) throw new Error("apps-in-toss 웹뷰 환경이 아니에요. 토스 앱 안에서만 호출할 수 있어요.");
}
const xs = "appsInTossEvent", Hs = /* @__PURE__ */ zt({
  subscriptionId: /* @__PURE__ */ Z(),
  kind: /* @__PURE__ */ Yt(["event", "error"]),
  payload: /* @__PURE__ */ ke(/* @__PURE__ */ Jt())
});
function Ws() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
const Ot = () => {
};
function C(e, t) {
  if (typeof window == "undefined") return Ot;
  Er();
  const r = He(), n = Ws(), s = r.addEventListener(xs, (c) => {
    var a, u;
    const o = /* @__PURE__ */ Zt(Hs, c);
    if (!o.success || o.output.subscriptionId !== n) return;
    const l = o.output;
    l.kind === "event" ? (a = t.onEvent) == null || a.call(t, l.payload) : (u = t.onError) == null || u.call(t, pr(l.payload));
  });
  return r.loose.__subscribeAppEvent({
    method: e,
    subscriptionId: n,
    params: t.params
  }).catch((c) => {
    var o;
    (o = t.onError) == null || o.call(t, c);
  }), () => {
    s(), r.loose.__unsubscribeAppEvent({ subscriptionId: n }).catch(Ot);
  };
}
function p(e, ...t) {
  return Er(), He().loose[e](...t).then(fr);
}
function Xs(e) {
  return (...t) => He().loose[e](...t).then(fr);
}
function Ks(e) {
  return () => m(e);
}
function qs(e) {
  return (t) => C(e, {
    params: t.options,
    onEvent: t.onEvent,
    onError: t.onError
  });
}
const zs = Object.assign((e) => p("getCachedStatusAppsInTossAdmob", e), { isSupported: () => m("isGetCachedStatusAppsInTossAdmobSupported") }), Ys = Object.assign((e) => {
  let t = !1;
  return p("loadAppsInTossAdmob", e.options).then((r) => {
    t || e.onEvent({
      type: "loaded",
      data: r
    });
  }).catch((r) => {
    t || e.onError(r);
  }), () => {
    t = !0;
  };
}, { isSupported: () => m("isLoadAppsInTossAdmobSupported") }), Js = Object.assign((e) => C("showAppsInTossAdmob", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), { isSupported: () => m("isShowAppsInTossAdmobSupported") }), Zs = "3.12.1";
function Ie() {
  var e;
  if (typeof window != "undefined")
    return (e = window.__appsInToss) == null ? void 0 : e.ads;
}
function We() {
  const e = Ie();
  if (e == null) throw new Error("[toss-ad] Failed to find injected sdk by host.");
  return e;
}
function Xe(e) {
  return e instanceof Error ? e : new Error(String(e));
}
function Qs(e) {
  var t, r;
  try {
    We().initialize({
      ...e,
      sdkVersion: Zs
    });
  } catch (n) {
    (r = (t = e.callbacks) == null ? void 0 : t.onInitializationFailed) == null || r.call(t, Xe(n));
  }
}
function ei(e, t, r = {}) {
  var n, s;
  try {
    We().attach(e, t, r);
  } catch (c) {
    (s = (n = r.callbacks) == null ? void 0 : n.onAdFailedToRender) == null || s.call(n, {
      slotId: "",
      adGroupId: e.trim(),
      adMetadata: {},
      error: {
        code: 0,
        message: Xe(c).message
      }
    });
  }
}
function ti(e, t, r = {}) {
  var n, s;
  try {
    return We().attachBanner(e, t, r);
  } catch (c) {
    return (s = (n = r.callbacks) == null ? void 0 : n.onAdFailedToRender) == null || s.call(n, {
      slotId: "",
      adGroupId: e.trim(),
      adMetadata: {},
      error: {
        code: 0,
        message: Xe(c).message
      }
    }), { destroy() {
    } };
  }
}
function ri(e) {
  var t;
  (t = Ie()) == null || t.destroy(e);
}
function ni() {
  var e;
  (e = Ie()) == null || e.destroyAll();
}
function Y() {
  var e, t;
  return (t = (e = Ie()) == null ? void 0 : e.initialize.isSupported()) != null ? t : !1;
}
const hr = {
  initialize: Object.assign(Qs, { isSupported: Y }),
  /**
  * @deprecated attach는 더 이상 권장되지 않습니다. attachBanner를 사용해주세요.
  */
  attach: Object.assign(ei, { isSupported: Y }),
  attachBanner: Object.assign(ti, { isSupported: Y }),
  destroy: Object.assign(ri, { isSupported: Y }),
  destroyAll: Object.assign(ni, { isSupported: Y })
}, Le = Object.assign((e) => C("loadFullScreenAd", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), { isSupported: () => m("isLoadFullScreenAdSupported") }), Ce = Object.assign((e) => C("showFullScreenAd", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), { isSupported: () => m("isShowFullScreenAdSupported") }), si = {
  loadAppsInTossAdMob: Ys,
  showAppsInTossAdMob: Js,
  isAppsInTossAdMobLoaded: zs
}, Ke = () => {
  try {
    return new URL(m("schemeUri")).searchParams.get("referrer");
  } catch {
    return null;
  }
}, qe = () => {
  try {
    const e = new URL(location.href);
    if (e.protocol !== "https:") throw new Error("Invalid URL");
    return {
      groupId: e.pathname,
      search: e.search.startsWith("?") ? e.search.substring(1) : e.search
    };
  } catch {
    return {
      groupId: "unknown",
      search: "unknown"
    };
  }
}, ie = (e) => p("eventLog", e), ze = (e) => {
  const t = e.split("-").join("").slice(0, 12);
  return new Date(Number.parseInt(t, 16));
}, ii = (e = {}) => {
  const { groupId: t, search: r } = qe();
  if (t === "unknown") return;
  const { log_name: n, ...s } = e;
  return ie({
    log_type: "event",
    log_name: n != null ? n : `${t}::click`,
    params: {
      ...s,
      search: r,
      referrer: Ke(),
      deployment_id: m("deploymentId"),
      deployment_timestamp: ze(m("deploymentId")).getTime(),
      event_type: "click"
    }
  });
}, oi = (e = {}) => {
  const { groupId: t, search: r } = qe();
  if (t === "unknown") return;
  const { log_name: n, ...s } = e;
  return ie({
    log_type: "event",
    log_name: n != null ? n : `${t}::impression`,
    params: {
      ...s,
      search: r,
      referrer: Ke(),
      deployment_id: m("deploymentId"),
      deployment_timestamp: ze(m("deploymentId")).getTime(),
      event_type: "impression"
    }
  });
}, ai = (e = {}) => {
  const { groupId: t, search: r } = qe();
  if (t === "unknown") return;
  const { log_name: n, ...s } = e;
  return ie({
    ...e,
    log_type: "screen",
    log_name: n != null ? n : `${t}::screen`,
    params: {
      search: r,
      referrer: Ke(),
      document_title: document.title,
      deployment_id: m("deploymentId"),
      deployment_timestamp: ze(m("deploymentId")).getTime(),
      ...s
    }
  });
}, ci = {
  /**
  * 앱에서 발생하는 이벤트를 기록해요.
  * `params`에는 `anonymous_key`가 자동 포함되고, `undefined`는 제외된 뒤 나머지는 string으로 정규화돼요.
  * sandbox에서는 콘솔에만 출력되고, 미지원 앱 버전에서는 에러 없이 조용히 무시돼요.
  * @since Toss - Android 5.208.0, iOS 5.208.0
  */
  log: ie,
  /**
  * 화면 진입 시점의 분석 로그를 남겨요.
  */
  screen: ai,
  /**
  * 요소가 노출되면 남기는 분석 로그를 기록해요.
  */
  impression: oi,
  /**
  * 터치나 클릭이 발생하면 분석 로그를 남겨요.
  */
  click: ii
};
var H = class extends Error {
  constructor({ methodName: e, message: t }) {
    super(), this.name = `${e} permission error`, this.message = t;
  }
}, Sr = class extends H {
  constructor() {
    super({
      methodName: "getClipboardText",
      message: "클립보드 읽기 권한이 거부되었어요."
    });
  }
};
function K(e, t, r) {
  return Object.assign(async (...s) => {
    if (await p("requestPermission", t) === "denied") throw new r();
    return e(...s);
  }, {
    getPermission: () => p("getPermission", t),
    openPermissionDialog: () => p("openPermissionDialog", t)
  });
}
const Ir = K(() => p("getClipboardText"), {
  name: "clipboard",
  access: "read"
}, Sr);
var Or = class extends H {
  constructor() {
    super({
      methodName: "setClipboardText",
      message: "클립보드 쓰기 권한이 거부되었어요."
    });
  }
};
const gr = K((e) => p("setClipboardText", { text: e }), {
  name: "clipboard",
  access: "write"
}, Or), ui = {
  /**
  * 클립보드에 저장된 텍스트를 가져와요. 텍스트가 없으면 빈 문자열을 반환해요.
  * 권한이 없으면 `GetClipboardTextPermissionError`가 발생해요.
  */
  getText: Ir,
  /**
  * 텍스트를 클립보드에 복사해요.
  * 권한이 없으면 `SetClipboardTextPermissionError`가 발생해요.
  */
  setText: gr
};
function T(e) {
  var n;
  if (m("operationalEnvironment") === "sandbox") return !0;
  const t = m("tossAppVersion"), r = m("platformOS") === "ios" ? e.ios : e.android;
  return r === void 0 ? !1 : r === "always" ? !0 : r === "never" ? !1 : It.gte((n = It.coerce(t)) != null ? n : t, r);
}
const gt = "UNSUPPORTED_APP_VERSION", mt = "UNSUPPORTED_OS_VERSION";
function li({ android: e, ios: t }) {
  return e == null && t == null ? "현재 토스앱 버전에서 사용할 수 없는 기능이에요. 토스앱을 최신 버전으로 업데이트해 주세요." : e != null && t != null ? e === t ? `토스앱 ${e} 이상에서 사용할 수 있어요.` : `토스앱 Android ${e}, iOS ${t} 이상에서 사용할 수 있어요.` : `${e != null ? "Android" : "iOS"} 토스앱 ${e != null ? e : t} 이상에서만 사용할 수 있어요.`;
}
function _t(e) {
  const t = new Error(li(e));
  return t.name = gt, t.code = gt, t;
}
function di({ android: e, ios: t }) {
  return e == null && t == null ? "현재 기기의 OS 버전에서 사용할 수 없는 기능이에요. OS를 최신 버전으로 업데이트해 주세요." : e != null && t != null ? `Android ${e}, iOS ${t} 이상에서만 사용할 수 있어요. 기기의 OS를 업데이트해 주세요.` : `${e != null ? "Android" : "iOS"} ${e != null ? e : t} 이상에서만 사용할 수 있어요.`;
}
function Rt(e) {
  const t = new Error(di(e));
  return t.name = mt, t.code = mt, t;
}
function pi(e) {
  return T(e);
}
function fi(e, t) {
  const { MIN_OS_VERSION: r, MIN_TOSS_APP_VERSION: n } = e;
  if (r == null) {
    if (!t()) throw _t(n != null ? n : {});
    return;
  }
  if (r[m("platformOS")] == null) throw Rt(r);
  if (n != null && !pi(n)) throw _t(n);
  if (!t()) throw Rt(r);
}
function A(e, t) {
  const r = t != null ? () => m(t) : () => {
    var n;
    return ((n = e.isSupported) == null ? void 0 : n.call(e)) !== !1;
  };
  return Object.assign((...n) => (fi(e, r), e(...n)), e, { isSupported: r });
}
const mr = Object.assign((e) => p("fetchAlbumItems", e != null ? e : {}), { isSupported: () => m("isFetchAlbumItemsSupported") });
var _r = class extends H {
  constructor() {
    super({
      methodName: "fetchContacts",
      message: "연락처 권한이 거부되었어요."
    });
  }
};
const Rr = K((e) => p("fetchContacts", e), {
  name: "contacts",
  access: "read"
}, _r), Ei = Object.assign(() => p("getFoldableDisplayInfo"), {
  MIN_TOSS_APP_VERSION: {
    android: "5.283.0",
    ios: "5.282.0"
  },
  isSupported: () => m("isGetFoldableDisplayInfoSupported")
});
var Ye = class extends H {
  constructor() {
    super({
      methodName: "getCurrentLocation",
      message: "위치 권한이 거부되었어요."
    });
  }
};
let hi = /* @__PURE__ */ function(e) {
  return e[e.Lowest = 1] = "Lowest", e[e.Low = 2] = "Low", e[e.Balanced = 3] = "Balanced", e[e.High = 4] = "High", e[e.Highest = 5] = "Highest", e[e.BestForNavigation = 6] = "BestForNavigation", e;
}({});
const Nr = K((e) => p("getCurrentLocation", e), {
  name: "geolocation",
  access: "access"
}, Ye);
var Ar = class extends H {
  constructor() {
    super({
      methodName: "fetchAlbumPhotos",
      message: "사진첩 권한이 거부되었어요."
    });
  }
};
const vr = K((e) => p("fetchAlbumPhotos", e != null ? e : {}), {
  name: "photos",
  access: "read"
}, Ar);
function yr() {
  return m("locale");
}
var Pr = class extends H {
  constructor() {
    super({
      methodName: "openCamera",
      message: "카메라 권한이 거부되었어요."
    });
  }
};
const br = K((e) => p("openCamera", e != null ? e : {}), {
  name: "camera",
  access: "access"
}, Pr), Tr = (e) => p("openURL", { url: e });
function wr() {
  return m("platformOS");
}
const Si = Object.assign(({ onEvent: e, onError: t }) => C("hingeStateChange", {
  onEvent: e,
  onError: t
}), {
  MIN_TOSS_APP_VERSION: {
    android: "5.283.0",
    ios: "5.282.0"
  },
  isSupported: () => m("isSubscribeHingeStateSupported")
}), Me = Ye, $r = Object.assign((e) => {
  let t = null, r = !1;
  return p("requestPermission", {
    name: "geolocation",
    access: "access"
  }).then((n) => {
    if (!r) {
      if (n === "denied") {
        e.onError(new Me());
        return;
      }
      t = C("startUpdateLocation", {
        params: e.options,
        onEvent: e.onEvent,
        onError: (s) => {
          const c = new Me();
          return s instanceof Error && s.name === c.name ? e.onError(c) : e.onError(s);
        }
      });
    }
  }).catch((n) => {
    e.onError(n);
  }), () => {
    r = !0, t == null || t(), t = null;
  };
}, {
  getPermission: () => p("getPermission", {
    name: "geolocation",
    access: "access"
  }),
  openPermissionDialog: () => p("openPermissionDialog", {
    name: "geolocation",
    access: "access"
  })
}), Lr = (e) => p("generateHapticFeedback", e), Ii = {
  /**
  * 사용자 로케일 정보예요. 값을 못 가져오면 기본값은 `ko-KR`이에요.
  */
  get locale() {
    return yr();
  },
  /**
  * 현재 플랫폼(`ios`/`android`) 정보예요.
  */
  get os() {
    return wr();
  },
  /**
  * 앨범에서 사진 목록을 불러와요.
  * 기본값은 `maxCount=10`, `maxWidth=1024`, `base64=false`예요. 권한이 없으면 `FetchAlbumPhotosPermissionError`가 발생해요.
  */
  getPhotos: vr,
  /**
  * 연락처 목록을 페이지 단위로 가져와요. `offset`은 첫 호출에 `0`, 이후 `nextOffset`을 사용해요.
  * 권한이 없으면 `FetchContactsPermissionError`가 발생해요.
  */
  getContacts: Rr,
  /**
  * 디바이스의 현재 위치를 한 번 조회해요. 지속 감지가 필요하면 `subscribeLocation`을 사용하세요.
  * 권한이 없으면 `GetCurrentLocationPermissionError`가 발생해요.
  */
  getLocation: Nr,
  /**
  * 카메라를 실행해 촬영한 이미지를 `{ id, dataUri }`로 반환해요.
  * 기본값은 `base64=false`, `maxWidth=1024`예요. 권한이 없으면 `OpenCameraPermissionError`가 발생해요.
  */
  openCamera: br,
  /**
  * 앨범에서 사진·동영상을 선택해 가져와요. 취소하면 빈 배열을 반환하고, `types`를 안 넘기면 사진만 선택돼요.
  * @since Toss - Android 5.261.0, iOS 5.261.0
  */
  getAlbumItems: A(mr, "isFetchAlbumItemsSupported"),
  /**
  * 폴더블 디스플레이인지와 조회한 순간의 힌지 상태를 `{ isFoldableDisplay, hingeState }`로 돌려줘요.
  * 상태 변화를 따라가려면 `Device.subscribeHingeState`를 쓰세요.
  * 토스앱이 Android 5.283.0, iOS 5.282.0보다 낮으면 `UNSUPPORTED_APP_VERSION` 에러를 던져요.
  * @since Toss - Android 5.283.0, iOS 5.282.0
  */
  getFoldableDisplayInfo: A(Ei, "isGetFoldableDisplayInfoSupported"),
  /**
  * 디바이스에 햅틱 진동을 일으켜요. `type`이 필수예요.
  */
  triggerHaptic: Lr,
  /**
  * 위치 변경을 계속 감지하고 콜백을 실행해요. 반환되는 cleanup 함수로 구독을 해제해야 해요.
  * `timeInterval`은 시스템 영향으로 지정값보다 길어질 수 있어요.
  * 권한이 없으면 `StartUpdateLocationPermissionError`가 발생해요.
  */
  subscribeLocation: $r,
  /**
  * 힌지 상태 변화를 구독해요. 구독을 시작할 때 현재 상태로 `onEvent`가 한 번 실행되고,
  * 그 뒤로는 상태가 바뀔 때마다 실행돼요.
  * 힌지 상태를 감지할 수 없는 기기에서는 `{ available: false, angle: null, status: "unknown" }`이 한 번만 와요.
  * 화면을 벗어날 때 반환된 함수를 호출해 구독을 해제하세요.
  * 토스앱이 Android 5.283.0, iOS 5.282.0보다 낮으면 호출 즉시 `UNSUPPORTED_APP_VERSION` 에러를 던져요.
  * @since Toss - Android 5.283.0, iOS 5.282.0
  */
  subscribeHingeState: A(Si, "isSubscribeHingeStateSupported"),
  /**
  * 지정한 URL을 기기의 기본 브라우저나 관련 앱에서 열어요.
  */
  openURL: Tr
}, Cr = {
  /**
  * 현재 배포 ID를 가져와요. 개발 환경에서는 `'local'`이에요.
  *
  * @deprecated 이 함수는 더 이상 사용되지 않아요. `Environment.deploymentId`를 사용해주세요.
  */
  getDeploymentId: () => m("deploymentId")
};
function Mr() {
  return m("deviceId");
}
function Vr() {
  return m("operationalEnvironment");
}
const Dr = () => p("getNetworkStatus"), Ur = Object.assign(async () => (await p("getServerTime")).serverTime, {
  MIN_TOSS_APP_VERSION: {
    android: "5.245.0",
    ios: "5.245.0"
  },
  isSupported: () => m("isGetServerTimeSupported")
});
function jr() {
  return m("groupId");
}
function Gr() {
  return m("schemeUri");
}
const Oi = (e) => p("openAppUpdateDialog", e != null ? e : {});
function kr() {
  return m("tossAppVersion");
}
const gi = {
  /**
  * 기기 고유 식별자예요.
  */
  get deviceId() {
    return Mr();
  },
  /**
  * 앱인토스 그룹 ID예요.
  */
  get groupId() {
    return jr();
  },
  /**
  * 운영 환경(`toss`/`sandbox`) 정보예요.
  */
  get environment() {
    return Vr();
  },
  /**
  * 토스 앱 버전 정보예요.
  */
  get tossAppVersion() {
    return kr();
  },
  /**
  * 현재 배포 ID예요. 개발 환경에서는 `'local'`이에요.
  */
  get deploymentId() {
    return Cr.getDeploymentId();
  },
  /**
  * 앱에 처음 진입할 때 사용한 스킴 URL이에요. 이후 페이지 이동은 반영되지 않아요.
  */
  get initialURL() {
    return Gr();
  },
  /**
  * 디바이스의 현재 네트워크 연결 상태를 가져와요.
  * `OFFLINE` | `WIFI` | `2G`–`5G` | `WWAN`(iOS) | `UNKNOWN`(Android) 중 하나예요.
  */
  getNetworkStatus: Dr,
  /**
  * 토스 앱 서버의 현재 시간을 Unix timestamp(ms)로 가져와요. 디바이스 시계가 아니에요.
  * @since Toss - Android 5.245.0, iOS 5.245.0
  */
  getServerTime: A(Ur, "isGetServerTimeSupported"),
  /**
  * 토스 앱 업데이트를 안내하는 다이얼로그를 띄워요.
  * 사용자가 업데이트를 누르면 스토어의 토스 앱 화면으로 이동하고 `"update"`를, 닫으면 `"close"`를 반환해요.
  */
  openAppUpdateDialog: A(Oi, "isOpenAppUpdateDialogSupported")
};
function mi() {
  return m("appsInTossGlobals");
}
const Fr = Object.assign((e) => p("openPDFViewer", e), {
  MIN_TOSS_APP_VERSION: {
    android: "5.261.0",
    ios: "5.261.0"
  },
  isSupported: () => m("isOpenPDFViewerSupported")
}), Nt = {
  android: "5.218.0",
  ios: "5.216.0"
}, Je = Object.assign(async (e) => {
  if (!Je.isSupported()) {
    console.warn("saveBase64Data is not supported in this app version");
    return;
  }
  await p("saveBase64Data", e);
}, {
  MIN_TOSS_APP_VERSION: Nt,
  isSupported: () => T(Nt)
}), _i = {
  /**
  * Base64로 인코딩된 데이터를 지정한 파일 이름과 MIME 타입으로 기기에 저장해요.
  * `fileName`에는 확장자를 포함해야 해요.
  * @since Toss - Android 5.218.0, iOS 5.216.0
  */
  saveBase64: A(Je),
  /**
  * Base64로 인코딩된 PDF 데이터를 네이티브 PDF 뷰어로 열어요. 뷰어를 닫으면 `'CLOSE'`를 반환해요.
  * @since Toss - Android 5.261.0, iOS 5.261.0
  */
  openPDFViewer: A(Fr, "isOpenPDFViewerSupported")
}, At = {
  android: "5.221.0",
  ios: "5.221.0"
}, Ze = Object.assign(async () => {
  if (Ze.isSupported())
    return p("getGameCenterGameProfile");
}, {
  MIN_TOSS_APP_VERSION: At,
  isSupported: () => T(At)
}), vt = {
  android: "5.221.0",
  ios: "5.221.0"
}, Qe = Object.assign(async () => {
  if (Qe.isSupported())
    return p("openGameCenterLeaderboard");
}, {
  MIN_TOSS_APP_VERSION: vt,
  isSupported: () => T(vt)
}), yt = {
  android: "5.221.0",
  ios: "5.221.0"
}, et = Object.assign(async (e) => {
  if (et.isSupported())
    return p("submitGameCenterLeaderBoardScore", e);
}, {
  MIN_TOSS_APP_VERSION: yt,
  isSupported: () => T(yt)
}), Ri = (e) => C("gameInfoOverlayHidden", {
  onEvent: e.onEvent,
  onError: e.onError
}), Ni = {
  /**
  * 게임센터 리더보드 웹뷰를 열어요.
  * @since Toss - Android 5.221.0, iOS 5.221.0
  */
  openLeaderboard: A(Qe),
  /**
  * 사용자의 게임 점수를 토스게임센터 리더보드에 제출해요.
  * `score`는 실수형 숫자의 문자열이어야 해요. 예: `"123.45"`
  * @since Toss - Android 5.221.0, iOS 5.221.0
  */
  setLeaderboardScore: A(et),
  /**
  * 토스게임센터 프로필 정보를 가져와요.
  * 프로필이 없으면 `statusCode: 'PROFILE_NOT_FOUND'`를 반환해요.
  * @since Toss - Android 5.221.0, iOS 5.221.0
  */
  getUserProfile: A(Ze),
  /**
  * 게임 정보 오버레이가 완전히 사라진 시점을 구독해요.
  * 반환되는 구독 해제 함수는 더 이상 이벤트가 필요하지 않을 때 호출하세요.
  */
  subscribeInfoOverlayHidden: Ri
}, Q = {
  android: "5.219.0",
  ios: "5.219.0"
}, Pt = {
  android: "5.234.0",
  ios: "5.231.0"
}, bt = {
  android: "5.231.0",
  ios: "5.231.0"
}, Tt = {
  android: "5.233.0",
  ios: "5.233.0"
}, wt = {
  android: "5.253.0",
  ios: "5.250.0"
}, ve = {
  android: "5.248.0",
  ios: "5.249.0"
}, Ai = Object.assign((e) => p("completeProductGrant", e.params), {
  MIN_TOSS_APP_VERSION: Tt,
  isSupported: () => T(Tt)
}), vi = Object.assign((e) => {
  var a;
  const t = () => {
  };
  if (!T(Q)) return t;
  const { options: r, onEvent: n, onError: s } = e, c = (a = r.sku) != null ? a : r.productId;
  if (!m("isRequestOneTimePurchaseSupported"))
    return p("iapCreateOneTimePurchaseOrder", { productId: c }).then((u) => {
      Promise.resolve(r.processProductGrant({ orderId: u.orderId })).then(() => {
        n({
          type: "success",
          data: u
        });
      }).catch((i) => {
        s(i);
      });
    }).catch((u) => {
      s(u);
    }), t;
  let o = !1;
  const l = (u) => {
    o || (o = !0, s(u));
  };
  return C("requestOneTimePurchase", {
    params: { sku: c },
    onEvent: async (u) => {
      if (u.type === "purchased") {
        let i;
        try {
          i = await r.processProductGrant({ orderId: u.data.orderId });
        } catch (h) {
          const R = p("processProductGrant", {
            orderId: u.data.orderId,
            isProductGranted: !1
          }).catch(l);
          l(h), await R;
          return;
        }
        await p("processProductGrant", {
          orderId: u.data.orderId,
          isProductGranted: i
        }).catch(l);
      } else o || n(u);
    },
    onError: l
  });
}, {
  MIN_TOSS_APP_VERSION: Q,
  isSupported: () => T(Q)
}), yi = Object.assign((e) => {
  const t = () => {
  };
  if (!T(ve)) return t;
  const { options: r, onEvent: n, onError: s } = e;
  let c = !1;
  const o = (i) => {
    c || (c = !0, s(i));
  }, { sku: l, offerId: a, processProductGrant: u } = r;
  return C("requestSubscriptionPurchase", {
    params: {
      sku: l,
      offerId: a != null ? a : null
    },
    onEvent: async (i) => {
      if (i.type === "purchased") {
        let h;
        try {
          h = await u({
            orderId: i.data.orderId,
            subscriptionId: i.data.subscriptionId
          });
        } catch (R) {
          const D = p("processProductGrant", {
            orderId: i.data.orderId,
            isProductGranted: !1
          }).catch(o);
          o(R), await D;
          return;
        }
        await p("processProductGrant", {
          orderId: i.data.orderId,
          isProductGranted: h
        }).catch(o);
      } else c || n(i);
    },
    onError: o
  });
}, {
  MIN_TOSS_APP_VERSION: ve,
  isSupported: () => T(ve)
}), Pi = Object.assign((e = {}) => p("getCompletedOrRefundedOrders", e), {
  MIN_TOSS_APP_VERSION: bt,
  isSupported: () => T(bt)
}), bi = Object.assign(() => p("getPendingOrders"), {
  MIN_TOSS_APP_VERSION: Pt,
  isSupported: () => T(Pt)
}), Ti = Object.assign(() => p("iapGetProductItemList"), {
  MIN_TOSS_APP_VERSION: Q,
  isSupported: () => T(Q)
}), wi = Object.assign((e) => p("getSubscriptionInfo", e), {
  MIN_TOSS_APP_VERSION: wt,
  isSupported: () => T(wt)
}), $i = {
  /**
  * 단건 인앱결제 주문서 페이지로 이동해요.
  * 반환되는 cleanup 함수는 결제 흐름이 끝나면 반드시 호출해야 해요.
  * 상품 식별자는 `sku`를 사용하세요. (`productId`는 deprecated)
  * @since Toss - Android 5.219.0, iOS 5.219.0
  */
  createOneTimePurchaseOrder: A(vi),
  /**
  * 구독 인앱결제 주문서 페이지로 이동해요.
  * 반환되는 cleanup 함수는 결제 흐름이 끝나면 반드시 호출해야 해요.
  * @since Toss - Android 5.248.0, iOS 5.249.0
  */
  createSubscriptionPurchaseOrder: A(yi),
  /**
  * 구매 가능한 상품 목록을 가져와요.
  * @since Toss - Android 5.219.0, iOS 5.219.0
  */
  getProductItemList: A(Ti),
  /**
  * 결제는 완료됐지만 상품이 아직 지급되지 않은 주문 목록을 가져와요.
  * @since Toss - Android 5.234.0, iOS 5.231.0
  */
  getPendingOrders: A(bi),
  /**
  * 완료·환불된 주문 목록을 가져와요. `hasNext` / `nextKey`로 페이지네이션해요.
  * @since Toss - Android 5.231.0, iOS 5.231.0
  */
  getCompletedOrRefundedOrders: A(Pi),
  /**
  * 상품 지급 완료를 앱에 알려요. `{ params: { orderId } }` 형태이며, 지급 완료 여부(boolean)를 반환해요.
  * @since Toss - Android 5.233.0, iOS 5.233.0
  */
  completeProductGrant: A(Ai),
  /**
  * 구독 주문의 현재 상태 정보를 가져와요. `{ params: { orderId } }` 형태예요.
  * @since Toss - Android 5.253.0, iOS 5.250.0
  */
  getSubscriptionInfo: A(wi)
}, Li = "ait:web-storage-migration:callback", Ci = 6e4;
function Mi() {
  const e = `${Li}:${crypto.randomUUID()}`;
  return new Promise((t, r) => {
    const n = () => {
      clearTimeout(c), window.removeEventListener(e, o);
    }, s = (l) => {
      n(), r(l instanceof Error ? l : new Error(String(l)));
    }, c = setTimeout(() => {
      s(/* @__PURE__ */ new Error("Web storage 요청 시간이 초과됐어요."));
    }, Ci), o = (l) => {
      const a = l.detail;
      if (n(), a.type === "error") {
        r(new Error(a.message));
        return;
      }
      t({
        previous: a.previous,
        current: a.current
      });
    };
    window.addEventListener(e, o);
    try {
      p("requestWebStorageMigration", { callbackEventName: e }).catch(s);
    } catch (l) {
      s(l);
    }
  });
}
const Vi = { getOriginStorage: Mi };
function Di(e) {
  return p("addAccessoryButton", {
    id: "navigation-bar-accessory-button",
    accessibilityLabel: e.accessibilityLabel,
    icon: e.icon
  });
}
function Ui() {
  return p("removeAccessoryButton");
}
const ji = (e) => p("setNavigationBarOptions", e), Gi = (e) => {
  var t;
  return C("navigationAccessoryEvent", {
    onEvent: () => e.onEvent(),
    onError: (t = e.onError) != null ? t : () => {
    }
  });
}, Br = {
  /**
  * 네비게이션 바에 액세서리 버튼을 추가해요.
  * `NavigationBar.subscribeAccessoryButton`으로 클릭 이벤트를 구독해요.
  */
  addAccessoryButton: Di,
  /**
  * `NavigationBar.addAccessoryButton`으로 추가한 액세서리 버튼을 제거해요.
  */
  removeAccessoryButton: Ui,
  /**
  * 액세서리 버튼 클릭을 구독해요.
  * 반환되는 함수를 호출하면 구독을 해제해요.
  */
  subscribeAccessoryButton: Gi,
  /**
  * 네비게이션 바 버튼·타이틀·투명·배경색·테마를 바꿔요.
  * 넘긴 필드만 반영하고, 생략한 필드는 직전에 적용된 값을 유지해요.
  */
  setOptions: ji
}, $t = {
  android: "5.255.0",
  ios: "5.255.0"
}, xr = Object.assign((e) => C("requestNotificationAgreement", {
  params: e.options,
  onEvent: (t) => e.onEvent(t),
  onError: (t) => {
    e.onError(t);
  }
}), {
  MIN_TOSS_APP_VERSION: $t,
  isSupported: () => T($t)
}), ki = {
  /**
  * 알림 동의 화면을 요청하고, 동의 결과를 콜백으로 전달해요.
  * `templateCode`는 콘솔 스마트발송 템플릿 코드예요. 반환되는 cleanup 함수로 콜백을 해제해야 해요.
  * @since Toss - Android 5.255.0, iOS 5.255.0
  */
  requestAgreement: A(xr)
};
function Fi(e) {
  return p("getPermission", e);
}
function Bi(e) {
  return p("openPermissionDialog", e);
}
function xi(e) {
  return p("requestPermission", e);
}
const Hr = {
  android: "5.232.0",
  ios: "5.232.0"
};
function Lt() {
  return T(Hr);
}
function Hi(e) {
  return typeof e == "object" && e !== null && "code" in e && typeof e.code == "string" && "message" in e && typeof e.message == "string";
}
const ee = Object.assign(async (e) => {
  if (Lt())
    try {
      const t = await p("grantPromotionReward", e);
      return t.key ? t : "ERROR";
    } catch (t) {
      return Hi(t) ? {
        errorCode: t.code,
        message: t.message
      } : "ERROR";
    }
}, {
  MIN_TOSS_APP_VERSION: Hr,
  isSupported: Lt
}), Wr = {
  android: "5.223.0",
  ios: "5.223.0"
};
function Ct() {
  return T(Wr);
}
const Xr = Object.assign((e) => Ct() ? C("contactsViral", {
  params: e.options,
  onEvent: e.onEvent,
  onError: (t) => e.onError(t)
}) : () => {
}, {
  MIN_TOSS_APP_VERSION: Wr,
  isSupported: Ct
});
function Mt(e, t) {
  const r = new Error(t);
  return r.name = e, r.code = e, r;
}
const Wi = {
  /**
  * 프로모션 코드를 사용해 유저에게 리워드를 지급해요. 성공 시 `{ key }`를 반환해요.
  * 지급 실패면 실패 코드(`error.code`)를 담은 에러를, 알 수 없는 오류면 `UNKNOWN_ERROR`를 throw해요.
  * @since Toss - Android 5.232.0, iOS 5.232.0
  */
  grantReward: A(Object.assign(async (e) => {
    const t = await ee({ params: e });
    if (t === "ERROR" || t === void 0) throw Mt("UNKNOWN_ERROR", "리워드 지급 중 알 수 없는 오류가 발생했어요.");
    if ("errorCode" in t) throw Mt(t.errorCode, t.message);
    return t;
  }, {
    isSupported: ee.isSupported,
    MIN_TOSS_APP_VERSION: ee.MIN_TOSS_APP_VERSION
  })),
  /**
  * 친구에게 공유하고 리워드를 받을 수 있는 기능을 제공해요.
  * `options.moduleId`는 콘솔 공유 리워드 UUID예요. 반환되는 cleanup 함수로 구독을 해제해야 해요.
  * @deprecated 이 API는 더 이상 사용을 권장하지 않아요.
  * @since Toss - Android 5.223.0, iOS 5.223.0
  */
  openContactsInvite: A(Xr)
}, Kr = Object.assign(() => p("requestMiniAppReview"), {
  MIN_TOSS_APP_VERSION: {
    android: "5.253.0",
    ios: "5.253.0"
  },
  isSupported: () => m("isRequestReviewSupported")
}), Xi = {
  /**
  * 유저에게 미니앱 리뷰를 요청해요.
  * @since Toss - Android 5.253.0, iOS 5.253.0
  */
  request: A(Kr, "isRequestReviewSupported")
}, Ki = (e) => C("safeAreaInsetsChange", {
  onEvent: e.onEvent,
  onError: () => {
  }
}), qr = {
  /**
  * 현재 Safe Area insets(top/bottom/left/right)를 동기로 반환해요.
  */
  get: () => m("safeAreaInsets"),
  /**
  * Safe Area insets 변경을 구독해요. insets가 바뀔 때만 이벤트가 발생해요.
  * 반환되는 구독 해제 함수는 언마운트 시 호출하세요.
  */
  subscribe: Ki
};
function qi() {
  return m("safeAreaInsets");
}
const zi = qr, zr = () => p("closeView"), Yr = (e) => p("setScreenAwakeMode", e), Jr = (e) => p("setIosSwipeGestureEnabled", e), Vt = {
  android: "5.215.0",
  ios: "5.215.0"
}, tt = Object.assign(async (e) => {
  if (tt.isSupported())
    return p("setDeviceOrientation", e);
}, {
  MIN_TOSS_APP_VERSION: Vt,
  isSupported: () => T(Vt)
}), Zr = (e) => p("setSecureScreen", e), Yi = {
  /**
  * 현재 화면을 닫아요.
  */
  close: zr,
  /**
  * 화면이 항상 켜져 있도록 설정하거나 해제해요. 앱 전체에 영향을 주므로 화면을 벗어날 때 이전 상태로 복구하세요.
  * 앱을 벗어나면 항상 켜짐 모드가 풀릴 수 있어요.
  */
  setAwakeMode: Yr,
  /**
  * 화면 캡쳐를 차단하거나 허용해요. `{ enabled: true }`면 차단, `false`면 허용이에요.
  */
  setSecure: Zr,
  /**
  * iOS에서 화면을 스와이프해 뒤로가기하는 기능을 켜거나 꺼요. 옵션 키는 `isEnabled`예요.
  */
  setIosSwipeBack: Jr,
  /**
  * 기기 화면 방향을 `'portrait'` 또는 `'landscape'`로 설정해요. 앱 전체에 영향을 주므로 화면을 벗어날 때 복구하세요.
  * @since Toss - Android 5.215.0, iOS 5.215.0
  */
  setOrientation: A(tt)
}, Ji = {
  android: "5.240.0",
  ios: "5.239.0"
};
async function Qr(e, t) {
  if (!T(Ji)) return await Zi(e);
  const { shareLink: r } = await p("getTossShareLink", {
    url: e,
    ogImageUrl: t
  });
  return r;
}
async function Zi(e) {
  const { shareLink: t } = await p("getTossShareLink", {}), r = new URL(t);
  return r.searchParams.set("deep_link_value", e), r.searchParams.set("af_dp", e), r.toString();
}
const en = (e) => p("share", e), Qi = {
  /**
  * 지정한 경로를 토스 앱에서 열 수 있는 공유 링크를 만들어요.
  * `path`는 `intoss://`로 시작하는 딥링크여야 해요. `ogImageUrl`은 토스앱 Android `5.240.0`, iOS `5.239.0` 이상에서만 동작해요.
  */
  createLink: ({ path: e, ogImageUrl: t }) => Qr(e, t),
  /**
  * 네이티브 공유 시트를 열어 메시지를 공유해요.
  */
  sendMessage: en
}, eo = () => p("clearStorage"), to = (e) => p("getStorageItem", { key: e }), ro = Object.assign((e) => p("getStorageItems", { keys: e }), { MIN_TOSS_APP_VERSION: {
  android: "5.270.0",
  ios: "5.270.0"
} }), no = (e) => p("removeStorageItem", { key: e }), so = (e, t) => p("setStorageItem", {
  key: e,
  value: t
}), io = Object.assign((e) => p("setStorageItems", { items: e }), { MIN_TOSS_APP_VERSION: {
  android: "5.270.0",
  ios: "5.270.0"
} }), oo = {
  /**
  * 로컬 저장소에서 문자열 값을 가져와요. 값이 없으면 `null`을 반환해요.
  */
  getItem: to,
  /**
  * 로컬 저장소에서 여러 문자열 값을 한 번에 가져와요. 저장되지 않은 키의 값은 `null`이에요.
  * @since Toss - Android 5.270.0, iOS 5.270.0
  */
  getItems: A(ro, "isGetStorageItemsSupported"),
  /**
  * 로컬 저장소에 문자열 값을 저장해요. 앱이 종료되어도 유지돼요.
  */
  setItem: so,
  /**
  * 로컬 저장소에 여러 문자열 값을 한 번에 저장해요.
  * @since Toss - Android 5.270.0, iOS 5.270.0
  */
  setItems: A(io, "isSetStorageItemsSupported"),
  /**
  * 특정 키의 값을 삭제해요.
  */
  removeItem: no,
  /**
  * 로컬 저장소의 모든 값을 삭제해요.
  */
  clearItems: eo
}, Dt = {
  android: "5.237.0",
  ios: "5.237.0"
}, rt = Object.assign(async () => {
  if (rt.isSupported())
    return p("getIsTossLoginIntegratedService");
}, {
  MIN_TOSS_APP_VERSION: Dt,
  isSupported: () => T(Dt)
}), tn = () => p("appLogin"), Ut = {
  android: "5.233.0",
  ios: "5.233.0"
}, nt = Object.assign(async (e) => {
  if (!nt.isSupported()) {
    console.warn("appsInTossSignTossCert is not supported in this app version");
    return;
  }
  await p("appsInTossSignTossCert", e);
}, {
  MIN_TOSS_APP_VERSION: Ut,
  isSupported: () => T(Ut)
}), ao = {
  /**
  * 토스 인증으로 로그인해요. 로그인이 완료되면 다시 토스 앱으로 이동해요.
  * 반환된 `authorizationCode`와 `referrer`는 서버로 전달해야 해요.
  */
  login: tn,
  /**
  * 유저가 토스 로그인을 연동했는지 여부를 확인해요.
  * 토스 로그인을 쓰지 않는 미니앱에서 호출하면 설정 오류로 throw될 수 있어요.
  * @since Toss - Android 5.237.0, iOS 5.237.0
  */
  isIntegrated: A(rt),
  /**
  * 토스 인증서를 사용해 서명해요. 본인확인·간편인증·전자서명의 `txId`가 필요해요.
  * @since Toss - Android 5.233.0, iOS 5.233.0
  */
  sign: A(nt)
};
function Ve(e) {
  return p("checkoutPayment", e.params);
}
const co = {
  android: "5.256.0",
  ios: "5.256.0"
};
function jt() {
  return m("isRequestTossPayPaysBillingSupported");
}
function rn(e) {
  return p("requestTossPayPaysBilling", e.params);
}
const De = Object.assign(async (e) => {
  if (!jt()) {
    console.warn("requestTossPayPaysBilling is not supported in this app version");
    return;
  }
  return rn(e);
}, {
  MIN_TOSS_APP_VERSION: co,
  isSupported: jt
}), uo = {
  /**
  * 토스페이 결제창을 띄우고 사용자 인증을 수행해요.
  * 결제창을 통해 사용자 인증만 하며, 실제 결제 처리는 인증 성공 후 서버에서 별도로 해야 해요.
  * `payToken`이 필요하며 `{ success, reason? }`를 반환해요.
  */
  authorize: (e) => Ve({ params: e }),
  /**
  * 토스페이 정기결제창을 띄우고 사용자 인증을 수행해요.
  * 결제창을 통해 사용자 인증만 하며, 실제 결제 처리는 인증 성공 후 서버에서 별도로 해야 해요.
  * `wrappedToken`이 필요하며 `{ success, reason? }`를 반환해요.
  * @since Toss - Android 5.256.0, iOS 5.256.0
  */
  authorizeSubscription: A(Object.assign(async (e) => await rn({ params: e }), { MIN_TOSS_APP_VERSION: De.MIN_TOSS_APP_VERSION }), "isRequestTossPayPaysBillingSupported"),
  /**
  * @deprecated TossPay.authorize를 사용해주세요
  */
  checkoutPayment: Ve,
  /**
  * @deprecated TossPay.authorizeSubscription을 사용해주세요
  */
  requestTossPayPaysBilling: De
}, lo = {
  /** 토스뱅크 */
  TOSSBANK: 92,
  /** 카카오뱅크 */
  KAKAOBANK: 90,
  /** 케이뱅크 */
  KBANK: 89,
  /** KB국민은행 */
  KOOKMIN: 4,
  /** 신한은행 */
  SHINHAN: 88,
  /** 우리은행 */
  WOORI: 20,
  /** 하나은행 */
  HANA: 81,
  /** IBK기업은행 */
  IBK: 3,
  /** KDB산업은행 */
  KDBBANK: 2,
  /** NH농협은행 */
  NONGHYEOP: 11,
  /** 농축협 */
  LOCALNONGHYEOP: 12,
  /** SC제일은행 */
  SC: 23,
  /** 씨티은행 */
  CITI: 27,
  /** iM뱅크 */
  IMBANK: 31,
  /** 부산은행 */
  BUSANBANK: 32,
  /** 경남은행 */
  KYONGNAMBANK: 39,
  /** 광주은행 */
  GWANGJUBANK: 34,
  /** 전북은행 */
  JEONBUKBANK: 37,
  /** 제주은행 */
  JEJUBANK: 35,
  /** 수협은행 */
  SUHYEOP: 7,
  /** 우체국 */
  POST: 71,
  /** 새마을금고 */
  SAEMAUL: 45,
  /** 신협 */
  SHINHYEOP: 48,
  /** 저축은행 */
  SAVINGBANK: 50,
  /** 산림조합 */
  SANLIM: 64,
  /** 토스증권 */
  TOSS_SECURITIES: 271,
  /** 미래에셋증권 */
  MIRAE_ASSET_SECURITIES: 238,
  /** 삼성증권 */
  SAMSUNG_SECURITIES: 240,
  /** 한국투자증권 */
  KOREA_INVESTMENT_AND_SECURITIES: 243,
  /** NH투자증권 */
  NH_INVESTMENT_AND_SECURITIES: 247,
  /** 키움증권 */
  KIWOOM_SECURITIES: 264,
  /** KB증권 */
  KB_SECURITIES: 218,
  /** 신한투자증권 */
  SHINHAN_SECURITIES: 278,
  /** 하나증권 */
  HANA_SECURITIES: 270,
  /** 대신증권 */
  DAISHIN_SECURITIES: 267,
  /** 메리츠증권 */
  MERITZ_SECURITIES: 287,
  /** 교보증권 */
  KYOBO_SECURITIES: 261,
  /** 한화투자증권 */
  HANWHA_INVESTMENT_AND_SECURITIES: 269,
  /** SK증권 */
  SK_SECURITIES: 266,
  /** 유안타증권 */
  YUANTA_SECURITIES: 209,
  /** 유진투자증권 */
  EUGENE_INVESTMENT_AND_SECURITIES: 280,
  /** DB증권 */
  DB_SECURITIES: 279,
  /** 신영증권 */
  SHINYOUNG_SECURITIES: 291,
  /** 카카오페이증권 */
  KAKAOPAY_SECURITIES: 288
}, Gt = Object.assign((e) => p("getAppsInTossTransferResult", e), { MIN_TOSS_APP_VERSION: {
  android: "5.277.0",
  ios: "5.277.0"
} }), kt = Object.assign((e) => p("startAppsInTossTransfer", e != null ? e : {}), { MIN_TOSS_APP_VERSION: {
  android: "5.277.0",
  ios: "5.277.0"
} }), po = /* @__PURE__ */ new Map([
  ["4300", "TRANSFER_NOT_FOUND"],
  ["4301", "SERVICE_UNAVAILABLE"],
  ["4302", "FEATURE_NOT_APPROVED"],
  ["4303", "INVALID_PARAMS"],
  ["4304", "ISSUE_REJECTED"],
  ["INVALID_REQUEST", "INVALID_PARAMS"]
]);
function Ft(e) {
  var s;
  const t = e instanceof Error ? e : new Error(String(e)), r = "code" in t ? t.code : void 0, n = (s = po.get(String(r))) != null ? s : "UNKNOWN_ERROR";
  throw Object.assign(new Error(t.message, { cause: t }), {
    name: n,
    code: n
  });
}
const fo = {
  /**
  * 토스 송금 화면을 열어요. 금액과 입금처를 생략하면 사용자가 송금 화면에서 직접 입력해요.
  * 응답의 `success`는 사용자가 송금 화면을 끝까지 진행했는지 여부이고 최종 송금 상태는 `Transfer.getResult`로 확인해요.
  * 실패하면 `SERVICE_UNAVAILABLE`·`FEATURE_NOT_APPROVED`·`INVALID_PARAMS`·`ISSUE_REJECTED` 코드를, 알 수 없는 오류면 `UNKNOWN_ERROR`를 담은 에러를 던져요.
  * @since Toss - Android 5.277.0, iOS 5.277.0
  */
  request: A(Object.assign((e) => kt(e).catch(Ft), { MIN_TOSS_APP_VERSION: kt.MIN_TOSS_APP_VERSION }), "isStartAppsInTossTransferSupported"),
  /**
  * 송금 결과를 조회해요. 지연이체(`PENDING`) 추적과 화면 재진입 복구에 써요.
  * 거래를 찾을 수 없으면 `TRANSFER_NOT_FOUND` 코드를 담은 에러를 던져요.
  * @since Toss - Android 5.277.0, iOS 5.277.0
  */
  getResult: A(Object.assign((e) => Gt(e).catch(Ft), { MIN_TOSS_APP_VERSION: Gt.MIN_TOSS_APP_VERSION }), "isStartAppsInTossTransferSupported"),
  /**
  * 송금 입금처 기관 코드(금융결제원 기관코드)예요. `Transfer.request`의 `depositBankCode`에 넣어요.
  * 유효성은 송금 시점에 최종 판정돼요.
  */
  bankCodes: lo
}, Bt = {
  android: "5.232.0",
  ios: "5.232.0"
}, W = Object.assign(async () => {
  if (W.isSupported())
    try {
      const e = await p("getAnonymousKey");
      return e.type === "HASH" ? e : "ERROR";
    } catch {
      return "ERROR";
    }
}, {
  MIN_TOSS_APP_VERSION: Bt,
  isSupported: () => T(Bt)
}), st = Object.assign(async (e) => {
  if (st.isSupported())
    return await p("getConsentedUserData", e);
}, {
  MIN_TOSS_APP_VERSION: {
    android: "5.264.0",
    ios: "5.264.0"
  },
  isSupported: () => m("isGetConsentedUserDataSupported")
}), nn = Object.assign(async (e) => await p("getDeclaredAgeRange", e), {
  MIN_TOSS_APP_VERSION: { ios: "5.266.0" },
  MIN_OS_VERSION: { ios: "26.0" },
  isSupported: () => m("isGetDeclaredAgeRangeSupported")
}), Eo = () => p("createAnonymousKeyAuthCode");
function ho(e) {
  const t = new Error(e);
  return t.name = "UNKNOWN_ERROR", t.code = "UNKNOWN_ERROR", t;
}
const So = {
  /**
  * 익명 사용자 키를 받기 위한 일회용 인증 코드를 발급해요.
  * 반환된 `code`를 파트너사 서버로 보내 교환하면 `hash`를 받을 수 있어요.
  * 코드는 일회용이며 `expiresIn`(초) 안에 써야 해요.
  * 교환으로 받은 `hash`는 `User.getAnonymousKey`의 `hash`와 같은 값이에요.
  */
  createAnonymousKeyAuthCode: Eo,
  /**
  * 미니앱에서 사용자의 고유 키를 가져와요. 성공 시 `{ type: 'HASH', hash }`를 반환해요.
  * 앱 버전이 부족하면 `UNSUPPORTED_APP_VERSION`, 알 수 없는 오류면 `UNKNOWN_ERROR`를 throw해요.
  * @since Toss - Android 5.232.0, iOS 5.232.0
  */
  getAnonymousKey: A(Object.assign(async () => {
    const e = await W();
    if (e === "ERROR") throw ho("사용자 키 조회 중 알 수 없는 오류가 발생했어요.");
    return e;
  }, {
    isSupported: W.isSupported,
    MIN_TOSS_APP_VERSION: W.MIN_TOSS_APP_VERSION
  })),
  /**
  * 사용자 동의 기반 데이터를 요청해요. `consentedUserDataKey`가 필요하고, 동의가 필요하면 약관 웹뷰를 띄워요.
  * @since Toss - Android 5.264.0, iOS 5.264.0
  */
  getConsentedData: A(st, "isGetConsentedUserDataSupported"),
  /**
  * iOS에서 선언된 연령 범위를 조회해요. iOS 26 이상과 토스앱 5.266.0 이상이 필요하고, `{ ageGates: number[] }`를 넘기세요.
  * OS 버전이 부족하면 `UNSUPPORTED_OS_VERSION`, 토스앱 버전이 부족하면 `UNSUPPORTED_APP_VERSION` 에러를 던져요.
  * @since Toss - iOS 5.266.0, OS - iOS 26.0
  */
  getDeclaredAgeRange: A(nn, "isGetDeclaredAgeRangeSupported")
}, Io = (e) => p("getViralCampaign", e), Oo = (e) => p("shareViralCampaign", e), go = (e) => p("trackViral", e), mo = {
  /**
  * 바이럴 캠페인 정보를 조회해요.
  */
  getCampaign: Io,
  /**
  * 바이럴 캠페인을 카카오톡으로 공유해요.
  */
  share: Oo,
  /**
  * 바이럴 캠페인 보상 지급 시점을 기록해요.
  */
  track: go
};
function it() {
  return { addEventListener: (e, t) => {
    var r;
    return C(e, {
      params: t.options,
      onEvent: t.onEvent,
      onError: (r = t.onError) != null ? r : () => {
      }
    });
  } };
}
const _o = it(), Ro = it(), No = (e) => C("onVisibilityChangedByTransparentServiceWeb", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), Ao = it(), vo = {
  /** @deprecated `NavigationBar.addAccessoryButton`을 사용해주세요. */
  addAccessoryButton: (e) => p("addAccessoryButton", {
    id: e.id,
    accessibilityLabel: e.title,
    icon: e.icon
  }),
  /** @deprecated `NavigationBar.removeAccessoryButton`을 사용해주세요. */
  removeAccessoryButton: Br.removeAccessoryButton
}, yo = W, Po = ee, bo = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  Accuracy: hi,
  Analytics: ci,
  Clipboard: ui,
  Device: Ii,
  Environment: gi,
  FetchAlbumPhotosPermissionError: Ar,
  FetchContactsPermissionError: _r,
  File: _i,
  Game: Ni,
  GetClipboardTextPermissionError: Sr,
  GetCurrentLocationPermissionError: Ye,
  GoogleAdMob: si,
  IAP: $i,
  Migration: Vi,
  NavigationBar: Br,
  Notification: ki,
  OpenCameraPermissionError: Pr,
  PermissionError: H,
  Promotion: Wi,
  Review: Xi,
  SafeArea: qr,
  SafeAreaInsets: zi,
  Screen: Yi,
  SetClipboardTextPermissionError: Or,
  Share: Qi,
  StartUpdateLocationPermissionError: Me,
  Storage: oo,
  TossAds: hr,
  TossAuth: ao,
  TossPay: uo,
  Transfer: fo,
  User: So,
  Viral: mo,
  appLogin: tn,
  appsInTossEvent: _o,
  appsInTossSignTossCert: nt,
  checkoutPayment: Ve,
  closeView: zr,
  contactsViral: Xr,
  createAsyncBridge: Xs,
  createConstantBridge: Ks,
  createEventBridge: qs,
  env: Cr,
  eventLog: ie,
  fetchAlbumItems: mr,
  fetchAlbumPhotos: vr,
  fetchContacts: Rr,
  generateHapticFeedback: Lr,
  getAnonymousKey: W,
  getAppsInTossGlobals: mi,
  getClipboardText: Ir,
  getConsentedUserData: st,
  getCurrentLocation: Nr,
  getDeclaredAgeRange: nn,
  getDeviceId: Mr,
  getGameCenterGameProfile: Ze,
  getGroupId: jr,
  getIsTossLoginIntegratedService: rt,
  getLocale: yr,
  getNetworkStatus: Dr,
  getOperationalEnvironment: Vr,
  getPermission: Fi,
  getPlatformOS: wr,
  getSafeAreaInsets: qi,
  getSchemeUri: Gr,
  getServerTime: Ur,
  getTossAppVersion: kr,
  getTossShareLink: Qr,
  getUserKeyForGame: yo,
  graniteEvent: Ro,
  grantPromotionReward: ee,
  grantPromotionRewardForGame: Po,
  isMinVersionSupported: T,
  loadFullScreenAd: Le,
  onVisibilityChangedByTransparentServiceWeb: No,
  openCamera: br,
  openGameCenterLeaderboard: Qe,
  openPDFViewer: Fr,
  openPermissionDialog: Bi,
  openURL: Tr,
  partner: vo,
  requestNotificationAgreement: xr,
  requestPermission: xi,
  requestReview: Kr,
  requestTossPayPaysBilling: De,
  saveBase64Data: Je,
  setClipboardText: gr,
  setDeviceOrientation: tt,
  setIosSwipeGestureEnabled: Jr,
  setScreenAwakeMode: Yr,
  setSecureScreen: Zr,
  share: en,
  showFullScreenAd: Ce,
  startUpdateLocation: $r,
  submitGameCenterLeaderBoardScore: et,
  tdsEvent: Ao
}, Symbol.toStringTag, { value: "Module" })), xt = "ait.v2.live.31ca1545c2a94307", J = "ait.v2.live.179268491ddc4113";
function fe(e) {
  return typeof e == "string" && e.indexOf("ait.") === 0;
}
function Ue(e) {
  try {
    return !!(e && typeof e.isSupported == "function" && e.isSupported());
  } catch {
    return !1;
  }
}
const sn = /* @__PURE__ */ function() {
  let e = !1, t = !1;
  function r() {
    if (fe(J) && !(e || t) && Ue(Le)) {
      t = !0;
      try {
        Le({
          options: { adGroupId: J },
          onEvent: (c) => {
            t = !1, c && c.type === "loaded" && (e = !0);
          },
          onError: () => {
            t = !1, e = !1;
          }
        });
      } catch {
        t = !1, e = !1;
      }
    }
  }
  function n() {
    return fe(J) && e && Ue(Ce);
  }
  function s(c) {
    const o = typeof c == "function" ? c : function() {
    };
    if (!n()) {
      o(!1);
      return;
    }
    let l = !1;
    const a = (u) => {
      l || (l = !0, e = !1, o(u), r());
    };
    try {
      Ce({
        options: { adGroupId: J },
        onEvent: (u) => {
          const i = u && u.type;
          i === "dismissed" ? a(!0) : i === "failedToShow" && a(!1);
        },
        onError: () => a(!1)
      });
    } catch {
      a(!1);
    }
  }
  return { preload: r, show: s };
}(), To = /* @__PURE__ */ function() {
  function e() {
    const n = document.getElementById("adSlot");
    n && (n.classList.remove("on"), document.body.classList.remove("has-ad"));
  }
  function t() {
    const n = document.getElementById("adSlot");
    n && (n.classList.add("on"), document.body.classList.add("has-ad"));
  }
  function r() {
    const n = document.getElementById("adSlot");
    if (!n || !fe(xt)) return;
    const s = bo && hr;
    if (!(!s || !s.initialize || !Ue(s.initialize)))
      try {
        s.initialize({
          callbacks: {
            onInitialized: () => {
              try {
                s.attachBanner(xt, n, {
                  theme: "dark",
                  tone: "grey",
                  variant: "card",
                  callbacks: {
                    onAdRendered: t,
                    onAdFailedToRender: e,
                    onNoFill: e
                  }
                });
              } catch {
                e();
              }
            },
            onInitializationFailed: e
          }
        });
      } catch {
        e();
      }
  }
  return { init: r };
}();
window.GameAds = {
  isReady() {
    return fe(J);
  },
  showInterstitial(e) {
    sn.show(e);
  }
};
function Ht() {
  To.init(), sn.preload();
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", Ht) : Ht();
