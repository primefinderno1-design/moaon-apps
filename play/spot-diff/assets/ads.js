const gn = {
  lang: void 0,
  message: void 0,
  abortEarly: void 0,
  abortPipeEarly: void 0
};
// @__NO_SIDE_EFFECTS__
function Kt(e) {
  return gn;
}
let Oe;
// @__NO_SIDE_EFFECTS__
function On(e) {
  return Oe == null ? void 0 : Oe.get(e);
}
let me;
// @__NO_SIDE_EFFECTS__
function mn(e) {
  return me == null ? void 0 : me.get(e);
}
let Re;
// @__NO_SIDE_EFFECTS__
function Rn(e, t) {
  var r;
  return (r = Re == null ? void 0 : Re.get(e)) == null ? void 0 : r.get(t);
}
// @__NO_SIDE_EFFECTS__
function ke(e) {
  var r, n, s;
  const t = typeof e;
  return t === "string" ? `"${e}"` : t === "number" || t === "bigint" || t === "boolean" ? `${e}` : t === "object" || t === "function" ? (s = e && ((n = (r = Object.getPrototypeOf(e)) == null ? void 0 : r.constructor) == null ? void 0 : n.name)) != null ? s : "null" : t;
}
function F(e, t, r, n, s) {
  var f, _, D, G, E, v, y, w;
  const c = s && "input" in s ? s.input : r.value, i = (_ = (f = s == null ? void 0 : s.expected) != null ? f : e.expects) != null ? _ : null, u = (D = s == null ? void 0 : s.received) != null ? D : /* @__PURE__ */ ke(c), a = {
    kind: e.kind,
    type: e.type,
    input: c,
    expected: i,
    received: u,
    message: `Invalid ${t}: ${i ? `Expected ${i} but r` : "R"}eceived ${u}`,
    requirement: e.requirement,
    path: s == null ? void 0 : s.path,
    issues: s == null ? void 0 : s.issues,
    lang: n.lang,
    abortEarly: n.abortEarly,
    abortPipeEarly: n.abortPipeEarly
  }, l = e.kind === "schema", o = (w = (y = (v = (E = (G = s == null ? void 0 : s.message) != null ? G : e.message) != null ? E : /* @__PURE__ */ Rn(e.reference, a.lang)) != null ? v : l ? /* @__PURE__ */ mn(a.lang) : null) != null ? y : n.message) != null ? w : /* @__PURE__ */ On(a.lang);
  o !== void 0 && (a.message = typeof o == "function" ? o(a) : o), l && (r.typed = !1), r.issues ? r.issues.push(a) : r.issues = [a];
}
// @__NO_SIDE_EFFECTS__
function _n(e, t) {
  return e === t || Number.isNaN(e) && Number.isNaN(t);
}
// @__NO_SIDE_EFFECTS__
function Nn(e, t) {
  return Object.prototype.hasOwnProperty.call(e, t) && t !== "__proto__" && t !== "prototype" && t !== "constructor";
}
// @__NO_SIDE_EFFECTS__
function An(e, t) {
  var n;
  const r = [...new Set(e)];
  return r.length > 1 ? `(${r.join(` ${t} `)})` : (n = r[0]) != null ? n : "never";
}
function x(e) {
  return e["~standard"] = {
    version: 1,
    vendor: "valibot",
    validate: (t) => e["~run"]({ value: t }, /* @__PURE__ */ Kt())
  }, e;
}
// @__NO_SIDE_EFFECTS__
function qt(e, t, r) {
  return typeof e.fallback == "function" ? e.fallback(t, r) : e.fallback;
}
// @__NO_SIDE_EFFECTS__
function Be(e, t, r) {
  return typeof e.default == "function" ? e.default(t, r) : e.default;
}
// @__NO_SIDE_EFFECTS__
function zt(e, t) {
  return x({
    kind: "schema",
    type: "literal",
    reference: zt,
    expects: /* @__PURE__ */ ke(e),
    async: !1,
    literal: e,
    message: t,
    "~run"(r, n) {
      return /* @__PURE__ */ _n(r.value, this.literal) ? r.typed = !0 : F(this, "type", r, n), r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Yt(e, t) {
  return x({
    kind: "schema",
    type: "loose_object",
    reference: Yt,
    expects: "Object",
    async: !1,
    entries: e,
    message: t,
    "~run"(r, n) {
      var c;
      const s = r.value;
      if (s && typeof s == "object") {
        r.typed = !0, r.value = {};
        for (const i in this.entries) {
          const u = this.entries[i], a = i in s;
          if (a || (u.type === "exact_optional" || u.type === "optional" || u.type === "nullish") && u.default !== void 0) {
            const l = a ? s[i] : /* @__PURE__ */ Be(u), o = u["~run"]({ value: l }, n);
            if (o.issues) {
              const f = {
                type: "object",
                origin: "value",
                input: s,
                key: i,
                value: l
              };
              for (const _ of o.issues)
                _.path ? _.path.unshift(f) : _.path = [f], (c = r.issues) == null || c.push(_);
              if (r.issues || (r.issues = o.issues), n.abortEarly) {
                r.typed = !1;
                break;
              }
            }
            o.typed || (r.typed = !1), r.value[i] = o.value;
          } else if (u.fallback !== void 0) r.value[i] = /* @__PURE__ */ qt(u);
          else if (u.type !== "exact_optional" && u.type !== "optional" && u.type !== "nullish" && (F(this, "key", r, n, {
            input: void 0,
            expected: `"${i}"`,
            path: [{
              type: "object",
              origin: "key",
              input: s,
              key: i,
              value: s[i]
            }]
          }), n.abortEarly))
            break;
        }
        if (!r.issues || !n.abortEarly)
          for (const i in s) /* @__PURE__ */ Nn(s, i) && !Object.prototype.hasOwnProperty.call(this.entries, i) && (r.value[i] = s[i]);
      } else F(this, "type", r, n);
      return r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Jt(e, t) {
  return x({
    kind: "schema",
    type: "object",
    reference: Jt,
    expects: "Object",
    async: !1,
    entries: e,
    message: t,
    "~run"(r, n) {
      var c;
      const s = r.value;
      if (s && typeof s == "object") {
        r.typed = !0, r.value = {};
        for (const i in this.entries) {
          const u = this.entries[i], a = i in s;
          if (a || (u.type === "exact_optional" || u.type === "optional" || u.type === "nullish") && u.default !== void 0) {
            const l = a ? s[i] : /* @__PURE__ */ Be(u), o = u["~run"]({ value: l }, n);
            if (o.issues) {
              const f = {
                type: "object",
                origin: "value",
                input: s,
                key: i,
                value: l
              };
              for (const _ of o.issues)
                _.path ? _.path.unshift(f) : _.path = [f], (c = r.issues) == null || c.push(_);
              if (r.issues || (r.issues = o.issues), n.abortEarly) {
                r.typed = !1;
                break;
              }
            }
            o.typed || (r.typed = !1), r.value[i] = o.value;
          } else if (u.fallback !== void 0) r.value[i] = /* @__PURE__ */ qt(u);
          else if (u.type !== "exact_optional" && u.type !== "optional" && u.type !== "nullish" && (F(this, "key", r, n, {
            input: void 0,
            expected: `"${i}"`,
            path: [{
              type: "object",
              origin: "key",
              input: s,
              key: i,
              value: s[i]
            }]
          }), n.abortEarly))
            break;
        }
      } else F(this, "type", r, n);
      return r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Fe(e, t) {
  return x({
    kind: "schema",
    type: "optional",
    reference: Fe,
    expects: `(${e.expects} | undefined)`,
    async: !1,
    wrapped: e,
    default: t,
    "~run"(r, n) {
      return r.value === void 0 && (this.default !== void 0 && (r.value = /* @__PURE__ */ Be(this, r, n)), r.value === void 0) ? (r.typed = !0, r) : this.wrapped["~run"](r, n);
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Zt(e, t) {
  return x({
    kind: "schema",
    type: "picklist",
    reference: Zt,
    expects: /* @__PURE__ */ An(e.map(ke), "|"),
    async: !1,
    options: e,
    message: t,
    "~run"(r, n) {
      return this.options.includes(r.value) ? r.typed = !0 : F(this, "type", r, n), r;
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
      return typeof t.value == "string" ? t.typed = !0 : F(this, "type", t, r), t;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Qt() {
  return x({
    kind: "schema",
    type: "unknown",
    reference: Qt,
    expects: "unknown",
    async: !1,
    "~run"(e) {
      return e.typed = !0, e;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function er(e, t, r) {
  const n = e["~run"]({ value: t }, /* @__PURE__ */ Kt());
  return {
    typed: n.typed,
    success: !n.issues,
    output: n.value,
    issues: n.issues
  };
}
var tr = class extends Error {
  constructor(e) {
    super(`An error occurred in the native bridge: ${e}`), this.name = "NativeMethodError";
  }
};
const vn = (e, t = Error) => {
  const r = typeof e == "string" ? JSON.parse(e) : e;
  if (r != null && r.__isError) {
    const n = new t(r.message);
    return n.name = r.name, n.stack = r.stack, n;
  }
  return e;
}, rr = (e, t, ...r) => {
  if (t)
    try {
      t(...r);
    } catch (n) {
      console.error(`[WebViewBridge] \`${e}\` threw:`, n);
    }
}, yn = () => ({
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
}), bn = ({ emitter: e, evaluate: t, eventId: r, failHandler: n = !1, methodName: s, onFallback: c }) => new Promise((i, u) => {
  const a = e.on(`${s}-${r}`, (l, o) => {
    a(), o ? n instanceof tr ? (rr("onFallback", c), u(vn(o))) : n instanceof Error ? u(n) : i(void 0) : i(l);
  });
  t();
}), Pn = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", Tn = 21, nr = (e = Tn) => Array.from({ length: e }, () => Pn[Math.floor(Math.random() * 62)]).join(""), be = (e, t) => {
  if (e === t) return !0;
  if (e && t && typeof e == "object" && typeof t == "object") {
    const r = Array.isArray(e), n = Array.isArray(t);
    let s, c, i;
    if (r && n) {
      if (c = e.length, c !== t.length) return !1;
      for (s = c; s-- !== 0; ) if (!be(e[s], t[s])) return !1;
      return !0;
    }
    if (r !== n) return !1;
    const u = Object.keys(e);
    if (c = u.length, c !== Object.keys(t).length) return !1;
    for (s = c; s-- !== 0; ) if (!Object.prototype.hasOwnProperty.call(t, u[s])) return !1;
    for (s = c; s-- !== 0; )
      if (i = u[s], !be(e[i], t[i])) return !1;
    return !0;
  }
  return e !== e && t !== t;
}, wn = (e) => {
  for (const t of Object.keys(e)) e[t] === void 0 && delete e[t];
  return e;
}, $n = (e, t) => `${e}-${t}:ack`;
var ct = class extends Error {
  constructor(e) {
    super(`Method ${e} is not defined`), this.name = "MethodNotFoundError";
  }
};
const Ln = () => new Proxy({}, { get: () => () => Promise.resolve() });
function re(e) {
  "@babel/helpers - typeof";
  return re = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(t) {
    return typeof t;
  } : function(t) {
    return t && typeof Symbol == "function" && t.constructor === Symbol && t !== Symbol.prototype ? "symbol" : typeof t;
  }, re(e);
}
function Cn(e, t) {
  if (re(e) != "object" || !e) return e;
  var r;
  if (typeof Symbol != "undefined" && (r = e[Symbol.toPrimitive]) !== void 0) {
    var n = r.call(e, t);
    if (re(n) != "object") return n;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return (t === "string" ? String : Number)(e);
}
function Mn(e) {
  var t = Cn(e, "string");
  return re(t) == "symbol" ? t : t + "";
}
function B(e, t, r) {
  return (t = Mn(t)) in e ? Object.defineProperty(e, t, {
    value: r,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[t] = r, e;
}
function ut(e, t) {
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
    t % 2 ? ut(Object(r), !0).forEach(function(n) {
      B(e, n, r[n]);
    }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : ut(Object(r)).forEach(function(n) {
      Object.defineProperty(e, n, Object.getOwnPropertyDescriptor(r, n));
    });
  }
  return e;
}
const Vn = (e, t = {}) => {
  const r = () => s, n = (l) => {
    const o = j(j({}, s), wn(l));
    if (be(s, o)) return;
    const f = s;
    s = o, i(s, f);
  };
  e.on("bridgeStateChange", (l) => {
    n(l);
  });
  let s = j({}, t);
  const c = /* @__PURE__ */ new Set(), i = (l, o) => {
    for (const f of c) f(l, o);
  };
  return {
    store: {
      getState: r,
      subscribe: (l) => (c.add(l), () => c.delete(l))
    },
    merge: (l) => {
      const o = s;
      s = j(j({}, s), l), i(s, o);
    }
  };
}, sr = (e = {}) => {
  const t = e;
  return {
    getState: () => t,
    subscribe: () => () => {
    }
  };
};
var Dn = class {
  constructor(e, t, r, n, s) {
    this._bridgeId = e, this._options = t, this._emitter = r, this._bridgeMethods = n, this._nativeInitialState = s, B(this, "_defaultTimeoutMs", 2e3), B(this, "_isListenerRegistered", !1), B(this, "store", sr()), B(this, "_mergeIntoStore", void 0), B(this, "_nativeBridgeMethodCount", 0), B(this, "loose", Ln()), this._hydrate(n, s);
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
      const c = nr();
      return new Promise((i, u) => {
        let a = !1, l;
        const o = this._emitter.on($n(e, c), () => {
          o(), clearTimeout(l);
        }), f = () => {
          a = !0, o(), clearTimeout(l);
        };
        r > 0 && (l = setTimeout(() => {
          a || (f(), t ? u(/* @__PURE__ */ new Error("Timeout")) : i(void 0));
        }, r)), bn({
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
          failHandler: t && new tr(e)
        }).then((_) => {
          a || (f(), i(_));
        }, (_) => {
          a || (f(), u(_));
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
    const { timeout: r = this._defaultTimeoutMs, onFallback: n, initialBridge: s = {} } = this._options, c = Object.entries(s).filter(([l, o]) => typeof o == "function"), i = c.map(([l]) => l);
    Object.defineProperties(this, Object.fromEntries(c.map(([l, o]) => [l, {
      value: o,
      writable: !0
    }]))), this._bridgeMethods = [...e, ...i], this._nativeBridgeMethodCount = e.length, this._nativeInitialState = t;
    const u = e.reduce((l, o) => {
      if (!this.isReactNativeWebView) return l;
      const f = this._createNativeMethod(o, this._willMethodThrowOnError(o), r, n);
      return Object.defineProperty(this, o, {
        value: f,
        writable: !1
      }), Object.assign(l, { [o]: f });
    }, j({}, s));
    this.loose = this._createLoose(u);
    const a = j(j({}, u), t);
    if (this._mergeIntoStore) this._mergeIntoStore(a);
    else {
      const { store: l, merge: o } = Vn(this._emitter, a);
      this.store = l, this._mergeIntoStore = o;
    }
    if (!this._isListenerRegistered) {
      const l = () => {
        document.visibilityState === "visible" && this._postMessage("getBridgeState");
      };
      document.addEventListener("visibilitychange", l), this._isListenerRegistered = !0;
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
const Un = (e) => e === !0, jn = (e = {
  timeout: 2e3,
  throwOnError: !1,
  debug: !1
}) => {
  var t, r;
  if (typeof window == "undefined") {
    var n;
    const E = (n = e == null ? void 0 : e.initialBridge) !== null && n !== void 0 ? n : {}, v = Object.entries(E).filter(([y, w]) => typeof w == "function").map(([y]) => y);
    return {
      addEventListener: (y, w) => () => {
      },
      loose: {},
      isWebViewBridgeAvailable: v.length > 0,
      isNativeMethodAvailable: (y) => v.includes(y),
      store: sr(e == null ? void 0 : e.initialBridge)
    };
  }
  e.debug && !window.ReactNativeWebView && console.warn("[WebViewBridge] Not in a WebView environment");
  const s = nr(), c = yn();
  window.nativeEmitterMap = j(j({}, window.nativeEmitterMap || {}), {}, { [s]: c }), window.nativeEmitter || (window.nativeEmitter = c);
  const i = (t = window.__bridgeMethods__) !== null && t !== void 0 ? t : [], u = new Dn(s, e, c, i, (r = window.__bridgeInitialState__) !== null && r !== void 0 ? r : {});
  if (i.length === 0) {
    const E = c.on("hydrate", ({ bridgeMethods: v, nativeInitialState: y, initialState: w }) => {
      E(), u._hydrate(v, y != null ? y : w);
    });
  }
  u._flushBatchedEvents(), !u._hasNativeBridgeMethods && u.isReactNativeWebView && u._requestHydrate();
  const { onFallback: a, onReady: l, initialBridge: o } = e, f = (E) => typeof (o == null ? void 0 : o[E]) == "function", _ = (E) => {
    if (u._hasNativeBridgeMethods || !u.isReactNativeWebView) return;
    const v = u._nativeMethod(E);
    return (...y) => v(...y).catch((w) => {
      throw Un(w) ? new ct(E) : w;
    });
  }, D = (E) => (u._postMessage("fallback", { method: E }), u._willMethodThrowOnError(E) ? (...v) => (rr("onFallback", a, E, v), Promise.reject(new ct(E))) : (e.debug && console.warn(`[WebViewBridge] ${E} is not defined, using fallback.`), () => Promise.resolve())), G = new Proxy(u, { get: (E, v) => {
    var y;
    if (v in E) {
      if (typeof v == "string" && f(v)) {
        var w;
        return (w = _(v)) !== null && w !== void 0 ? w : Reflect.get(E, v);
      }
      return Reflect.get(E, v);
    }
    if (!(typeof v != "string" || v === "then"))
      return (y = _(v)) !== null && y !== void 0 ? y : D(v);
  } });
  return l == null || l(G), G;
};
var Pe = { exports: {} };
const or = 256, Gn = Number.MAX_SAFE_INTEGER || /* istanbul ignore next */
9007199254740991, kn = 16, Bn = or - 6, Fn = [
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
  MAX_LENGTH: or,
  MAX_SAFE_COMPONENT_LENGTH: kn,
  MAX_SAFE_BUILD_LENGTH: Bn,
  MAX_SAFE_INTEGER: Gn,
  WHITESPACE_CHARACTERS: Fn,
  FLAG_INCLUDE_PRERELEASE: 1,
  FLAG_LOOSE: 2
};
const xn = typeof process == "object" && process.env && process.env.NODE_DEBUG && /\bsemver\b/i.test(process.env.NODE_DEBUG) ? (...e) => console.error("SEMVER", ...e) : () => {
};
var he = xn;
(function(e, t) {
  const {
    MAX_SAFE_COMPONENT_LENGTH: r,
    MAX_SAFE_BUILD_LENGTH: n,
    MAX_LENGTH: s
  } = Ee, c = he;
  t = e.exports = {};
  const i = t.re = [], u = t.safeRe = [], a = t.src = [], l = t.safeSrc = [], o = t.t = {};
  let f = 0;
  const _ = "[a-zA-Z0-9-]", D = [
    ["\\s", 1],
    ["\\d", s],
    [_, n]
  ], G = (v) => {
    for (const [y, w] of D)
      v = v.split(`${y}*`).join(`${y}{0,${w}}`).split(`${y}+`).join(`${y}{1,${w}}`);
    return v;
  }, E = (v, y, w) => {
    const z = G(y), k = f++;
    c(v, k, y), o[v] = k, a[k] = y, l[k] = z, i[k] = new RegExp(y, w ? "g" : void 0), u[k] = new RegExp(z, w ? "g" : void 0);
  };
  E("NUMERICIDENTIFIER", "0|[1-9]\\d*"), E("NUMERICIDENTIFIERLOOSE", "\\d+"), E("NONNUMERICIDENTIFIER", `\\d*[a-zA-Z-]${_}*`), E("MAINVERSION", `(${a[o.NUMERICIDENTIFIER]})\\.(${a[o.NUMERICIDENTIFIER]})\\.(${a[o.NUMERICIDENTIFIER]})`), E("MAINVERSIONLOOSE", `(${a[o.NUMERICIDENTIFIERLOOSE]})\\.(${a[o.NUMERICIDENTIFIERLOOSE]})\\.(${a[o.NUMERICIDENTIFIERLOOSE]})`), E("PRERELEASEIDENTIFIER", `(?:${a[o.NONNUMERICIDENTIFIER]}|${a[o.NUMERICIDENTIFIER]})`), E("PRERELEASEIDENTIFIERLOOSE", `(?:${a[o.NONNUMERICIDENTIFIER]}|${a[o.NUMERICIDENTIFIERLOOSE]})`), E("PRERELEASE", `(?:-(${a[o.PRERELEASEIDENTIFIER]}(?:\\.${a[o.PRERELEASEIDENTIFIER]})*))`), E("PRERELEASELOOSE", `(?:-?(${a[o.PRERELEASEIDENTIFIERLOOSE]}(?:\\.${a[o.PRERELEASEIDENTIFIERLOOSE]})*))`), E("BUILDIDENTIFIER", `${_}+`), E("BUILD", `(?:\\+(${a[o.BUILDIDENTIFIER]}(?:\\.${a[o.BUILDIDENTIFIER]})*))`), E("FULLPLAIN", `v?${a[o.MAINVERSION]}${a[o.PRERELEASE]}?${a[o.BUILD]}?`), E("FULL", `^${a[o.FULLPLAIN]}$`), E("LOOSEPLAIN", `[v=\\s]*${a[o.MAINVERSIONLOOSE]}${a[o.PRERELEASELOOSE]}?${a[o.BUILD]}?`), E("LOOSE", `^${a[o.LOOSEPLAIN]}$`), E("GTLT", "((?:<|>)?=?)"), E("XRANGEIDENTIFIERLOOSE", `${a[o.NUMERICIDENTIFIERLOOSE]}|x|X|\\*`), E("XRANGEIDENTIFIER", `${a[o.NUMERICIDENTIFIER]}|x|X|\\*`), E("XRANGEPLAIN", `[v=\\s]*(${a[o.XRANGEIDENTIFIER]})(?:\\.(${a[o.XRANGEIDENTIFIER]})(?:\\.(${a[o.XRANGEIDENTIFIER]})(?:${a[o.PRERELEASE]})?${a[o.BUILD]}?)?)?`), E("XRANGEPLAINLOOSE", `[v=\\s]*(${a[o.XRANGEIDENTIFIERLOOSE]})(?:\\.(${a[o.XRANGEIDENTIFIERLOOSE]})(?:\\.(${a[o.XRANGEIDENTIFIERLOOSE]})(?:${a[o.PRERELEASELOOSE]})?${a[o.BUILD]}?)?)?`), E("XRANGE", `^${a[o.GTLT]}\\s*${a[o.XRANGEPLAIN]}$`), E("XRANGELOOSE", `^${a[o.GTLT]}\\s*${a[o.XRANGEPLAINLOOSE]}$`), E("COERCEPLAIN", `(^|[^\\d])(\\d{1,${r}})(?:\\.(\\d{1,${r}}))?(?:\\.(\\d{1,${r}}))?`), E("COERCE", `${a[o.COERCEPLAIN]}(?:$|[^\\d])`), E("COERCEFULL", a[o.COERCEPLAIN] + `(?:${a[o.PRERELEASE]})?(?:${a[o.BUILD]})?(?:$|[^\\d])`), E("COERCERTL", a[o.COERCE], !0), E("COERCERTLFULL", a[o.COERCEFULL], !0), E("LONETILDE", "(?:~>?)"), E("TILDETRIM", `(\\s*)${a[o.LONETILDE]}\\s+`, !0), t.tildeTrimReplace = "$1~", E("TILDE", `^${a[o.LONETILDE]}${a[o.XRANGEPLAIN]}$`), E("TILDELOOSE", `^${a[o.LONETILDE]}${a[o.XRANGEPLAINLOOSE]}$`), E("LONECARET", "(?:\\^)"), E("CARETTRIM", `(\\s*)${a[o.LONECARET]}\\s+`, !0), t.caretTrimReplace = "$1^", E("CARET", `^${a[o.LONECARET]}${a[o.XRANGEPLAIN]}$`), E("CARETLOOSE", `^${a[o.LONECARET]}${a[o.XRANGEPLAINLOOSE]}$`), E("COMPARATORLOOSE", `^${a[o.GTLT]}\\s*(${a[o.LOOSEPLAIN]})$|^$`), E("COMPARATOR", `^${a[o.GTLT]}\\s*(${a[o.FULLPLAIN]})$|^$`), E("COMPARATORTRIM", `(\\s*)${a[o.GTLT]}\\s*(${a[o.LOOSEPLAIN]}|${a[o.XRANGEPLAIN]})`, !0), t.comparatorTrimReplace = "$1$2$3", E("HYPHENRANGE", `^\\s*(${a[o.XRANGEPLAIN]})\\s+-\\s+(${a[o.XRANGEPLAIN]})\\s*$`), E("HYPHENRANGELOOSE", `^\\s*(${a[o.XRANGEPLAINLOOSE]})\\s+-\\s+(${a[o.XRANGEPLAINLOOSE]})\\s*$`), E("STAR", "(<|>)?=?\\s*\\*"), E("GTE0", "^\\s*>=\\s*0\\.0\\.0\\s*$"), E("GTE0PRE", "^\\s*>=\\s*0\\.0\\.0-0\\s*$");
})(Pe, Pe.exports);
var se = Pe.exports;
const Hn = Object.freeze({ loose: !0 }), Wn = Object.freeze({}), Xn = (e) => e ? typeof e != "object" ? Hn : e : Wn;
var xe = Xn;
const lt = /^[0-9]+$/, Kn = (e, t) => {
  if (typeof e == "number" && typeof t == "number")
    return e === t ? 0 : e < t ? -1 : 1;
  const r = lt.test(e), n = lt.test(t);
  return r && n && (e = +e, t = +t), e === t ? 0 : r && !n ? -1 : n && !r ? 1 : e < t ? -1 : 1;
};
var qn = {
  compareIdentifiers: Kn
};
const ae = he, { MAX_LENGTH: dt, MAX_SAFE_INTEGER: ce } = Ee, { safeRe: ue, t: le } = se, zn = xe, { compareIdentifiers: Te } = qn, Yn = (e, t) => {
  const r = t.split(".");
  if (r.length > e.length)
    return !1;
  for (let n = 0; n < r.length; n++)
    if (Te(e[n], r[n]) !== 0)
      return !1;
  return !0;
};
let Jn = class U {
  constructor(t, r) {
    if (r = zn(r), t instanceof U) {
      if (t.loose === !!r.loose && t.includePrerelease === !!r.includePrerelease)
        return t;
      t = t.version;
    } else if (typeof t != "string")
      throw new TypeError(`Invalid version. Must be a string. Got type "${typeof t}".`);
    if (t.length > dt)
      throw new TypeError(
        `version is longer than ${dt} characters`
      );
    ae("SemVer", t, r), this.options = r, this.loose = !!r.loose, this.includePrerelease = !!r.includePrerelease;
    const n = t.trim().match(r.loose ? ue[le.LOOSE] : ue[le.FULL]);
    if (!n)
      throw new TypeError(`Invalid Version: ${t}`);
    if (this.raw = t, this.major = +n[1], this.minor = +n[2], this.patch = +n[3], this.major > ce || this.major < 0)
      throw new TypeError("Invalid major version");
    if (this.minor > ce || this.minor < 0)
      throw new TypeError("Invalid minor version");
    if (this.patch > ce || this.patch < 0)
      throw new TypeError("Invalid patch version");
    n[4] ? this.prerelease = n[4].split(".").map((s) => {
      if (/^[0-9]+$/.test(s)) {
        const c = +s;
        if (c >= 0 && c < ce)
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
    if (ae("SemVer.compare", this.version, this.options, t), !(t instanceof U)) {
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
      if (ae("prerelease compare", r, n, s), n === void 0 && s === void 0)
        return 0;
      if (s === void 0)
        return 1;
      if (n === void 0)
        return -1;
      if (n === s)
        continue;
      return Te(n, s);
    } while (++r);
  }
  compareBuild(t) {
    t instanceof U || (t = new U(t, this.options));
    let r = 0;
    do {
      const n = this.build[r], s = t.build[r];
      if (ae("build compare", r, n, s), n === void 0 && s === void 0)
        return 0;
      if (s === void 0)
        return 1;
      if (n === void 0)
        return -1;
      if (n === s)
        continue;
      return Te(n, s);
    } while (++r);
  }
  // preminor will bump the version up to the next minor release, and immediately
  // down to pre-release. premajor and prepatch work the same way.
  inc(t, r, n) {
    if (t.startsWith("pre")) {
      if (!r && n === !1)
        throw new Error("invalid increment argument: identifier is empty");
      if (r) {
        const s = `-${r}`.match(this.options.loose ? ue[le.PRERELEASELOOSE] : ue[le.PRERELEASE]);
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
          if (n === !1 && (c = [r]), Yn(this.prerelease, r)) {
            const i = this.prerelease[r.split(".").length];
            isNaN(i) && (this.prerelease = c);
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
var oe = Jn;
const pt = oe, Zn = (e, t, r = !1) => {
  if (e instanceof pt)
    return e;
  try {
    return new pt(e, t);
  } catch (n) {
    if (!r)
      return null;
    throw n;
  }
};
var Qn = Zn;
const ft = oe, es = (e, t, r) => new ft(e, r).compare(new ft(t, r));
var K = es;
const ts = K, rs = (e, t, r) => ts(e, t, r) > 0;
var ns = rs;
const ss = K, os = (e, t, r) => ss(e, t, r) < 0;
var is = os;
const as = K, cs = (e, t, r) => as(e, t, r) === 0;
var us = cs;
const ls = K, ds = (e, t, r) => ls(e, t, r) !== 0;
var ps = ds;
const fs = K, Es = (e, t, r) => fs(e, t, r) >= 0;
var ir = Es;
const hs = K, Ss = (e, t, r) => hs(e, t, r) <= 0;
var Is = Ss;
const gs = us, Os = ps, ms = ns, Rs = ir, _s = is, Ns = Is, As = (e, t, r, n) => {
  switch (t) {
    case "===":
      return typeof e == "object" && (e = e.version), typeof r == "object" && (r = r.version), e === r;
    case "!==":
      return typeof e == "object" && (e = e.version), typeof r == "object" && (r = r.version), e !== r;
    case "":
    case "=":
    case "==":
      return gs(e, r, n);
    case "!=":
      return Os(e, r, n);
    case ">":
      return ms(e, r, n);
    case ">=":
      return Rs(e, r, n);
    case "<":
      return _s(e, r, n);
    case "<=":
      return Ns(e, r, n);
    default:
      throw new TypeError(`Invalid operator: ${t}`);
  }
};
var vs = As;
const ys = oe, bs = Qn, { safeRe: de, t: pe } = se, Ps = (e, t) => {
  if (e instanceof ys)
    return e;
  if (typeof e == "number" && (e = String(e)), typeof e != "string")
    return null;
  t = t || {};
  let r = null;
  if (!t.rtl)
    r = e.match(t.includePrerelease ? de[pe.COERCEFULL] : de[pe.COERCE]);
  else {
    const a = t.includePrerelease ? de[pe.COERCERTLFULL] : de[pe.COERCERTL];
    let l;
    for (; (l = a.exec(e)) && (!r || r.index + r[0].length !== e.length); )
      (!r || l.index + l[0].length !== r.index + r[0].length) && (r = l), a.lastIndex = l.index + l[1].length + l[2].length;
    a.lastIndex = -1;
  }
  if (r === null)
    return null;
  const n = r[2], s = r[3] || "0", c = r[4] || "0", i = t.includePrerelease && r[5] ? `-${r[5]}` : "", u = t.includePrerelease && r[6] ? `+${r[6]}` : "";
  return bs(`${n}.${s}.${c}${i}${u}`, t);
};
var Ts = Ps;
class ws {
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
var $s = ws;
const {
  MAX_LENGTH: we,
  MAX_SAFE_BUILD_LENGTH: ar,
  WHITESPACE_CHARACTERS: Ls
} = Ee, cr = new Uint8Array(65536);
for (const e of Ls)
  cr[e.charCodeAt(0)] = 1;
const $e = (e) => e !== void 0 && cr[e.charCodeAt(0)] === 1, Et = (e) => e === "v" || e === "=" || $e(e), ne = (e) => e !== void 0 && e >= "0" && e <= "9", ur = (e) => e !== void 0 && (e >= "a" && e <= "z" || e >= "A" && e <= "Z"), lr = (e) => ne(e) || ur(e) || e === "-", Le = (e) => ne(e) || e === "x" || e === "X" || e === "*", dr = (e, t, r, n) => {
  if (!ne(e[t]))
    return t;
  if (t >= n.start && t < n.end)
    return Math.min(t + r, n.end);
  if (t >= n.previousStart && t < n.previousEnd)
    return Math.min(t + r, n.previousEnd);
  let s = t + 1;
  for (; ne(e[s]); )
    s++;
  return n.previousStart = n.start, n.previousEnd = n.end, n.start = t, n.end = s, Math.min(t + r, s);
}, He = (e, t, r, n) => !r && e[t] === "0" ? t + 1 : dr(e, t, r ? we : we + 1, n), _e = (e, t, r, n) => {
  const s = dr(e, t, we, n);
  if (ur(e[s]) || e[s] === "-") {
    let c = s + 1;
    const i = c + ar;
    for (; c < i && lr(e[c]); )
      c++;
    return c;
  }
  return He(e, t, r, n);
}, pr = (e, t, r, n) => {
  const s = e[t] === "-";
  if (!r && !s)
    return t;
  const c = t + (s ? 1 : 0);
  let i = _e(e, c, r, n);
  if (i === c) {
    if (!r || !s)
      return t;
    i = _e(e, t, r, n);
  }
  for (; e[i] === "."; ) {
    const u = _e(e, i + 1, r, n);
    if (u === i + 1)
      break;
    i = u;
  }
  return i;
}, ht = (e, t) => {
  let r = t;
  for (; r - t < ar && lr(e[r]); )
    r++;
  return r;
}, fr = (e, t) => {
  if (e[t] !== "+")
    return t;
  let r = ht(e, t + 1);
  if (r === t + 1)
    return t;
  for (; e[r] === "."; ) {
    const n = ht(e, r + 1);
    if (n === r + 1)
      break;
    r = n;
  }
  return r;
}, Cs = (e, t, r) => {
  let n = t;
  for (let c = 0; c < 3; c++) {
    const i = He(e, n, !0, r);
    if (i === n)
      return t;
    if (n = i, c < 2) {
      if (e[n] !== ".")
        return t;
      n++;
    }
  }
  const s = pr(e, n, !0, r);
  return fr(e, s);
}, St = (e, t, r) => ne(e[t]) ? He(e, t, !1, r) : Le(e[t]) ? t + 1 : t, Ms = (e, t, r) => {
  let n = St(e, t, r);
  for (let c = 0; c < 2; c++) {
    if (e[n] !== ".")
      return n;
    const i = St(e, n + 1, r);
    if (i === n + 1)
      return n;
    n = i;
  }
  const s = pr(e, n, !1, r);
  return fr(e, s);
}, Vs = (e, t, r) => {
  const n = Cs(e, t, r);
  return n !== t ? n : Ms(e, t, r);
}, Ds = (e, t) => {
  let r = t;
  return $e(e[r]) && r++, (e[r] === "<" || e[r] === ">") && r++, e[r] === "=" && r++, $e(e[r]) ? r : -1;
}, Us = (e) => {
  let t = "", r = 0, n = 0;
  const s = { start: -1, end: -1, previousStart: -1, previousEnd: -1 };
  for (; n < e.length; ) {
    const c = n;
    if (e[n] === "<" || e[n] === ">")
      n++;
    else if (!Et(e[n]) && !Le(e[n])) {
      n++;
      continue;
    }
    for (; n < e.length && Et(e[n]); )
      n++;
    if (!Le(e[n]))
      continue;
    const i = Ds(e, c);
    i !== -1 && (t += e.slice(r, i), r = i + 1), n = Vs(e, n, s);
  }
  return t + e.slice(r);
};
var js = Us, Ne, It;
function V() {
  if (It) return Ne;
  It = 1;
  const e = /\s+/g;
  class t {
    constructor(d, g) {
      if (g = s(g), d instanceof t)
        return d.loose === !!g.loose && d.includePrerelease === !!g.includePrerelease ? d : new t(d.raw, g);
      if (d instanceof c)
        return this.raw = d.value, this.set = [[d]], this.formatted = void 0, this;
      if (this.options = g, this.loose = !!g.loose, this.includePrerelease = !!g.includePrerelease, this.raw = d.trim().replace(e, " "), this.set = this.raw.split("||").map((I) => this.parseRange(I.trim())).filter((I) => I.length), !this.set.length)
        throw new TypeError(`Invalid SemVer Range: ${this.raw}`);
      if (this.set.length > 1) {
        const I = this.set[0];
        if (this.set = this.set.filter((R) => !y(R[0])), this.set.length === 0)
          this.set = [I];
        else if (this.set.length > 1) {
          for (const R of this.set)
            if (R.length === 1 && w(R[0])) {
              this.set = [R];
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
          const g = this.set[d];
          for (let I = 0; I < g.length; I++)
            I > 0 && (this.formatted += " "), this.formatted += g[I].toString().trim();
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
      const I = ((this.options.includePrerelease && G) | (this.options.loose && E)) + ":" + d, R = n.get(I);
      if (R)
        return R;
      const S = this.options.loose, O = S ? l[f.HYPHENRANGELOOSE] : l[f.HYPHENRANGE];
      d = d.replace(O, Sn(this.options.includePrerelease)), i("hyphen replace", d), d = a(d), i("comparator trim", d), d = d.replace(l[f.TILDETRIM], _), i("tilde trim", d), d = d.replace(l[f.CARETTRIM], D), i("caret trim", d);
      let P = d.split(" ").map(($) => k($, this.options)).join(" ").split(/\s+/).map(($) => hn($, this.options));
      S && (P = P.filter(($) => (i("loose invalid filter", $, this.options), !!$.match(l[f.COMPARATORLOOSE])))), i("range list", P);
      const N = /* @__PURE__ */ new Map(), b = P.map(($) => new c($, this.options));
      for (const $ of b) {
        if (y($))
          return [$];
        N.set($.value, $);
      }
      N.size > 1 && N.has("") && N.delete("");
      const M = [...N.values()];
      return n.set(I, M), M;
    }
    intersects(d, g) {
      if (!(d instanceof t))
        throw new TypeError("a Range is required");
      return this.set.some((I) => z(I, g) && d.set.some((R) => z(R, g) && I.every((S) => R.every((O) => S.intersects(O, g)))));
    }
    // if ANY of the sets match ALL of its comparators, then pass
    test(d) {
      if (!d)
        return !1;
      if (typeof d == "string")
        try {
          d = new u(d, this.options);
        } catch {
          return !1;
        }
      for (let g = 0; g < this.set.length; g++)
        if (In(this.set[g], d, this.options))
          return !0;
      return !1;
    }
  }
  Ne = t;
  const r = $s, n = new r(), s = xe, c = Se(), i = he, u = oe, a = js, {
    safeRe: l,
    src: o,
    t: f,
    tildeTrimReplace: _,
    caretTrimReplace: D
  } = se, { FLAG_INCLUDE_PRERELEASE: G, FLAG_LOOSE: E } = Ee, v = new RegExp(o[f.BUILD], "g"), y = (h) => h.value === "<0.0.0-0", w = (h) => h.value === "", z = (h, d) => {
    let g = !0;
    const I = h.slice();
    let R = I.pop();
    for (; g && I.length; )
      g = I.every((S) => R.intersects(S, d)), R = I.pop();
    return g;
  }, k = (h, d) => (h = h.replace(l[f.BUILD], ""), i("comp", h, d), h = ln(h, d), i("caret", h), h = cn(h, d), i("tildes", h), h = pn(h, d), i("xrange", h), h = En(h, d), i("stars", h), h), L = (h) => !h || h.toLowerCase() === "x" || h === "*", an = (h, d, g) => L(h) && !L(d) || L(d) && g && !L(g), cn = (h, d) => h.trim().split(/\s+/).map((g) => un(g, d)).join(" "), un = (h, d) => {
    const g = d.loose ? l[f.TILDELOOSE] : l[f.TILDE], I = d.includePrerelease ? "-0" : "";
    return h.replace(g, (R, S, O, P, N) => {
      i("tilde", h, R, S, O, P, N);
      let b;
      return L(S) ? b = "" : L(O) ? b = `>=${S}.0.0${I} <${+S + 1}.0.0-0` : L(P) ? b = `>=${S}.${O}.0${I} <${S}.${+O + 1}.0-0` : N ? (i("replaceTilde pr", N), b = `>=${S}.${O}.${P}-${N} <${S}.${+O + 1}.0-0`) : b = `>=${S}.${O}.${P} <${S}.${+O + 1}.0-0`, i("tilde return", b), b;
    });
  }, ln = (h, d) => h.trim().split(/\s+/).map((g) => dn(g, d)).join(" "), dn = (h, d) => {
    i("caret", h, d);
    const g = d.loose ? l[f.CARETLOOSE] : l[f.CARET], I = d.includePrerelease ? "-0" : "";
    return h.replace(g, (R, S, O, P, N) => {
      i("caret", h, R, S, O, P, N);
      let b;
      return L(S) ? b = "" : L(O) ? b = `>=${S}.0.0${I} <${+S + 1}.0.0-0` : L(P) ? S === "0" ? b = `>=${S}.${O}.0${I} <${S}.${+O + 1}.0-0` : b = `>=${S}.${O}.0${I} <${+S + 1}.0.0-0` : N ? (i("replaceCaret pr", N), S === "0" ? O === "0" ? b = `>=${S}.${O}.${P}-${N} <${S}.${O}.${+P + 1}-0` : b = `>=${S}.${O}.${P}-${N} <${S}.${+O + 1}.0-0` : b = `>=${S}.${O}.${P}-${N} <${+S + 1}.0.0-0`) : (i("no pr"), S === "0" ? O === "0" ? b = `>=${S}.${O}.${P} <${S}.${O}.${+P + 1}-0` : b = `>=${S}.${O}.${P} <${S}.${+O + 1}.0-0` : b = `>=${S}.${O}.${P} <${+S + 1}.0.0-0`), i("caret return", b), b;
    });
  }, pn = (h, d) => (i("replaceXRanges", h, d), h.split(/\s+/).map((g) => fn(g, d)).join(" ")), fn = (h, d) => {
    h = h.trim();
    const g = d.loose ? l[f.XRANGELOOSE] : l[f.XRANGE];
    return h.replace(g, (I, R, S, O, P, N) => {
      if (i("xRange", h, I, R, S, O, P, N), an(S, O, P))
        return h;
      const b = L(S), M = b || L(O), $ = M || L(P), Y = $;
      return R === "=" && Y && (R = ""), N = d.includePrerelease ? "-0" : "", b ? R === ">" || R === "<" ? I = "<0.0.0-0" : I = "*" : R && Y ? (M && (O = 0), P = 0, R === ">" ? (R = ">=", M ? (S = +S + 1, O = 0, P = 0) : (O = +O + 1, P = 0)) : R === "<=" && (R = "<", M ? S = +S + 1 : O = +O + 1), R === "<" && (N = "-0"), I = `${R + S}.${O}.${P}${N}`) : M ? I = `>=${S}.0.0${N} <${+S + 1}.0.0-0` : $ && (I = `>=${S}.${O}.0${N} <${S}.${+O + 1}.0-0`), i("xRange return", I), I;
    });
  }, En = (h, d) => (i("replaceStars", h, d), h.trim().replace(l[f.STAR], "")), hn = (h, d) => (i("replaceGTE0", h, d), h.trim().replace(l[d.includePrerelease ? f.GTE0PRE : f.GTE0], "")), Sn = (h) => (d, g, I, R, S, O, P, N, b, M, $, Y) => (L(I) ? g = "" : L(R) ? g = `>=${I}.0.0${h ? "-0" : ""}` : L(S) ? g = `>=${I}.${R}.0${h ? "-0" : ""}` : O ? g = `>=${g}` : g = `>=${g}${h ? "-0" : ""}`, L(b) ? N = "" : L(M) ? N = `<${+b + 1}.0.0-0` : L($) ? N = `<${b}.${+M + 1}.0-0` : Y ? N = `<=${b}.${M}.${$}-${Y}` : h ? N = `<${b}.${M}.${+$ + 1}-0` : N = `<=${N}`, `${g} ${N}`.trim()), In = (h, d, g) => {
    for (let I = 0; I < h.length; I++)
      if (!h[I].test(d))
        return !1;
    if (d.prerelease.length && !g.includePrerelease) {
      for (let I = 0; I < h.length; I++)
        if (i(h[I].semver), h[I].semver !== c.ANY && h[I].semver.prerelease.length > 0) {
          const R = h[I].semver;
          if (R.major === d.major && R.minor === d.minor && R.patch === d.patch)
            return !0;
        }
      return !1;
    }
    return !0;
  };
  return Ne;
}
var Ae, gt;
function Se() {
  if (gt) return Ae;
  gt = 1;
  const e = Symbol("SemVer ANY");
  class t {
    static get ANY() {
      return e;
    }
    constructor(o, f) {
      if (f = r(f), o instanceof t) {
        if (o.loose === !!f.loose)
          return o;
        o = o.value;
      }
      o = o.trim().split(/\s+/).join(" "), i("comparator", o, f), this.options = f, this.loose = !!f.loose, this.parse(o), this.semver === e ? this.value = "" : this.value = this.operator + this.semver.version, i("comp", this);
    }
    parse(o) {
      const f = this.options.loose ? n[s.COMPARATORLOOSE] : n[s.COMPARATOR], _ = o.match(f);
      if (!_)
        throw new TypeError(`Invalid comparator: ${o}`);
      this.operator = _[1] !== void 0 ? _[1] : "", this.operator === "=" && (this.operator = ""), _[2] ? this.semver = new u(_[2], this.options.loose) : this.semver = e;
    }
    toString() {
      return this.value;
    }
    test(o) {
      if (i("Comparator.test", o, this.options.loose), this.semver === e || o === e)
        return !0;
      if (typeof o == "string")
        try {
          o = new u(o, this.options);
        } catch {
          return !1;
        }
      return c(o, this.operator, this.semver, this.options);
    }
    intersects(o, f) {
      if (!(o instanceof t))
        throw new TypeError("a Comparator is required");
      return this.operator === "" ? this.value === "" ? !0 : new a(o.value, f).test(this.value) : o.operator === "" ? o.value === "" ? !0 : new a(this.value, f).test(o.semver) : (f = r(f), f.includePrerelease && (this.value === "<0.0.0-0" || o.value === "<0.0.0-0") || !f.includePrerelease && (this.value.startsWith("<0.0.0") || o.value.startsWith("<0.0.0")) ? !1 : !!(this.operator.startsWith(">") && o.operator.startsWith(">") || this.operator.startsWith("<") && o.operator.startsWith("<") || this.semver.version === o.semver.version && this.operator.includes("=") && o.operator.includes("=") || c(this.semver, "<", o.semver, f) && this.operator.startsWith(">") && o.operator.startsWith("<") || c(this.semver, ">", o.semver, f) && this.operator.startsWith("<") && o.operator.startsWith(">")));
    }
  }
  Ae = t;
  const r = xe, { safeRe: n, t: s } = se, c = vs, i = he, u = oe, a = V();
  return Ae;
}
V();
V();
V();
V();
V();
V();
const Gs = Se(), { ANY: wi } = Gs;
V();
V();
V();
const We = Se(), { ANY: $i } = We;
new We(">=0.0.0-0");
new We(">=0.0.0");
const ve = se, ks = ir, Bs = Ts;
Se();
V();
var Ot = {
  gte: ks,
  coerce: Bs,
  re: ve.re,
  src: ve.src,
  tokens: ve.t
};
function m(e) {
  return window.__appsInTossConstants[e];
}
const Fs = /* @__PURE__ */ Yt({
  __instanceof: /* @__PURE__ */ zt("Error"),
  name: /* @__PURE__ */ Z(),
  message: /* @__PURE__ */ Z(),
  stack: /* @__PURE__ */ Fe(/* @__PURE__ */ Z())
});
function Er(e) {
  const t = /* @__PURE__ */ er(Fs, e);
  if (!t.success) return e;
  const { __instanceof: r, name: n, message: s, stack: c, ...i } = t.output, u = new Error(s);
  return u.name = n, u.stack = c, Object.entries(i).forEach(([a, l]) => {
    u[a] = l;
  }), u;
}
function hr(e) {
  const t = Er(e);
  if (t !== e) throw t;
  return e;
}
function xs() {
  return jn({
    timeout: 0,
    throwOnError: !0
  });
}
let fe = null;
function Xe() {
  return fe != null || (fe = xs()), fe;
}
function Sr() {
  if (typeof window == "undefined" || window.ReactNativeWebView == null) throw new Error("apps-in-toss 웹뷰 환경이 아니에요. 토스 앱 안에서만 호출할 수 있어요.");
}
const Hs = "appsInTossEvent", Ws = /* @__PURE__ */ Jt({
  subscriptionId: /* @__PURE__ */ Z(),
  kind: /* @__PURE__ */ Zt(["event", "error"]),
  payload: /* @__PURE__ */ Fe(/* @__PURE__ */ Qt())
});
function Xs() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
const mt = () => {
};
function C(e, t) {
  if (typeof window == "undefined") return mt;
  Sr();
  const r = Xe(), n = Xs(), s = r.addEventListener(Hs, (c) => {
    var a, l;
    const i = /* @__PURE__ */ er(Ws, c);
    if (!i.success || i.output.subscriptionId !== n) return;
    const u = i.output;
    u.kind === "event" ? (a = t.onEvent) == null || a.call(t, u.payload) : (l = t.onError) == null || l.call(t, Er(u.payload));
  });
  return r.loose.__subscribeAppEvent({
    method: e,
    subscriptionId: n,
    params: t.params
  }).catch((c) => {
    var i;
    (i = t.onError) == null || i.call(t, c);
  }), () => {
    s(), r.loose.__unsubscribeAppEvent({ subscriptionId: n }).catch(mt);
  };
}
function p(e, ...t) {
  return Sr(), Xe().loose[e](...t).then(hr);
}
function Ks(e) {
  return (...t) => Xe().loose[e](...t).then(hr);
}
function qs(e) {
  return () => m(e);
}
function zs(e) {
  return (t) => C(e, {
    params: t.options,
    onEvent: t.onEvent,
    onError: t.onError
  });
}
const Ys = Object.assign((e) => p("getCachedStatusAppsInTossAdmob", e), { isSupported: () => m("isGetCachedStatusAppsInTossAdmobSupported") }), Js = Object.assign((e) => {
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
}, { isSupported: () => m("isLoadAppsInTossAdmobSupported") }), Zs = Object.assign((e) => C("showAppsInTossAdmob", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), { isSupported: () => m("isShowAppsInTossAdmobSupported") }), Qs = "3.12.1";
function Ie() {
  var e;
  if (typeof window != "undefined")
    return (e = window.__appsInToss) == null ? void 0 : e.ads;
}
function Ke() {
  const e = Ie();
  if (e == null) throw new Error("[toss-ad] Failed to find injected sdk by host.");
  return e;
}
function qe(e) {
  return e instanceof Error ? e : new Error(String(e));
}
function eo(e) {
  var t, r;
  try {
    Ke().initialize({
      ...e,
      sdkVersion: Qs
    });
  } catch (n) {
    (r = (t = e.callbacks) == null ? void 0 : t.onInitializationFailed) == null || r.call(t, qe(n));
  }
}
function to(e, t, r = {}) {
  var n, s;
  try {
    Ke().attach(e, t, r);
  } catch (c) {
    (s = (n = r.callbacks) == null ? void 0 : n.onAdFailedToRender) == null || s.call(n, {
      slotId: "",
      adGroupId: e.trim(),
      adMetadata: {},
      error: {
        code: 0,
        message: qe(c).message
      }
    });
  }
}
function ro(e, t, r = {}) {
  var n, s;
  try {
    return Ke().attachBanner(e, t, r);
  } catch (c) {
    return (s = (n = r.callbacks) == null ? void 0 : n.onAdFailedToRender) == null || s.call(n, {
      slotId: "",
      adGroupId: e.trim(),
      adMetadata: {},
      error: {
        code: 0,
        message: qe(c).message
      }
    }), { destroy() {
    } };
  }
}
function no(e) {
  var t;
  (t = Ie()) == null || t.destroy(e);
}
function so() {
  var e;
  (e = Ie()) == null || e.destroyAll();
}
function J() {
  var e, t;
  return (t = (e = Ie()) == null ? void 0 : e.initialize.isSupported()) != null ? t : !1;
}
const Ir = {
  initialize: Object.assign(eo, { isSupported: J }),
  /**
  * @deprecated attach는 더 이상 권장되지 않습니다. attachBanner를 사용해주세요.
  */
  attach: Object.assign(to, { isSupported: J }),
  attachBanner: Object.assign(ro, { isSupported: J }),
  destroy: Object.assign(no, { isSupported: J }),
  destroyAll: Object.assign(so, { isSupported: J })
}, Ce = Object.assign((e) => C("loadFullScreenAd", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), { isSupported: () => m("isLoadFullScreenAdSupported") }), Me = Object.assign((e) => C("showFullScreenAd", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), { isSupported: () => m("isShowFullScreenAdSupported") }), oo = {
  loadAppsInTossAdMob: Js,
  showAppsInTossAdMob: Zs,
  isAppsInTossAdMobLoaded: Ys
}, ze = () => {
  try {
    return new URL(m("schemeUri")).searchParams.get("referrer");
  } catch {
    return null;
  }
}, Ye = () => {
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
}, ie = (e) => p("eventLog", e), Je = (e) => {
  const t = e.split("-").join("").slice(0, 12);
  return new Date(Number.parseInt(t, 16));
}, io = (e = {}) => {
  const { groupId: t, search: r } = Ye();
  if (t === "unknown") return;
  const { log_name: n, ...s } = e;
  return ie({
    log_type: "event",
    log_name: n != null ? n : `${t}::click`,
    params: {
      ...s,
      search: r,
      referrer: ze(),
      deployment_id: m("deploymentId"),
      deployment_timestamp: Je(m("deploymentId")).getTime(),
      event_type: "click"
    }
  });
}, ao = (e = {}) => {
  const { groupId: t, search: r } = Ye();
  if (t === "unknown") return;
  const { log_name: n, ...s } = e;
  return ie({
    log_type: "event",
    log_name: n != null ? n : `${t}::impression`,
    params: {
      ...s,
      search: r,
      referrer: ze(),
      deployment_id: m("deploymentId"),
      deployment_timestamp: Je(m("deploymentId")).getTime(),
      event_type: "impression"
    }
  });
}, co = (e = {}) => {
  const { groupId: t, search: r } = Ye();
  if (t === "unknown") return;
  const { log_name: n, ...s } = e;
  return ie({
    ...e,
    log_type: "screen",
    log_name: n != null ? n : `${t}::screen`,
    params: {
      search: r,
      referrer: ze(),
      document_title: document.title,
      deployment_id: m("deploymentId"),
      deployment_timestamp: Je(m("deploymentId")).getTime(),
      ...s
    }
  });
}, uo = {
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
  screen: co,
  /**
  * 요소가 노출되면 남기는 분석 로그를 기록해요.
  */
  impression: ao,
  /**
  * 터치나 클릭이 발생하면 분석 로그를 남겨요.
  */
  click: io
};
var H = class extends Error {
  constructor({ methodName: e, message: t }) {
    super(), this.name = `${e} permission error`, this.message = t;
  }
}, gr = class extends H {
  constructor() {
    super({
      methodName: "getClipboardText",
      message: "클립보드 읽기 권한이 거부되었어요."
    });
  }
};
function q(e, t, r) {
  return Object.assign(async (...s) => {
    if (await p("requestPermission", t) === "denied") throw new r();
    return e(...s);
  }, {
    getPermission: () => p("getPermission", t),
    openPermissionDialog: () => p("openPermissionDialog", t)
  });
}
const Or = q(() => p("getClipboardText"), {
  name: "clipboard",
  access: "read"
}, gr);
var mr = class extends H {
  constructor() {
    super({
      methodName: "setClipboardText",
      message: "클립보드 쓰기 권한이 거부되었어요."
    });
  }
};
const Rr = q((e) => p("setClipboardText", { text: e }), {
  name: "clipboard",
  access: "write"
}, mr), lo = {
  /**
  * 클립보드에 저장된 텍스트를 가져와요. 텍스트가 없으면 빈 문자열을 반환해요.
  * 권한이 없으면 `GetClipboardTextPermissionError`가 발생해요.
  */
  getText: Or,
  /**
  * 텍스트를 클립보드에 복사해요.
  * 권한이 없으면 `SetClipboardTextPermissionError`가 발생해요.
  */
  setText: Rr
};
function T(e) {
  var n;
  if (m("operationalEnvironment") === "sandbox") return !0;
  const t = m("tossAppVersion"), r = m("platformOS") === "ios" ? e.ios : e.android;
  return r === void 0 ? !1 : r === "always" ? !0 : r === "never" ? !1 : Ot.gte((n = Ot.coerce(t)) != null ? n : t, r);
}
const Rt = "UNSUPPORTED_APP_VERSION", _t = "UNSUPPORTED_OS_VERSION";
function po({ android: e, ios: t }) {
  return e == null && t == null ? "현재 토스앱 버전에서 사용할 수 없는 기능이에요. 토스앱을 최신 버전으로 업데이트해 주세요." : e != null && t != null ? e === t ? `토스앱 ${e} 이상에서 사용할 수 있어요.` : `토스앱 Android ${e}, iOS ${t} 이상에서 사용할 수 있어요.` : `${e != null ? "Android" : "iOS"} 토스앱 ${e != null ? e : t} 이상에서만 사용할 수 있어요.`;
}
function Nt(e) {
  const t = new Error(po(e));
  return t.name = Rt, t.code = Rt, t;
}
function fo({ android: e, ios: t }) {
  return e == null && t == null ? "현재 기기의 OS 버전에서 사용할 수 없는 기능이에요. OS를 최신 버전으로 업데이트해 주세요." : e != null && t != null ? `Android ${e}, iOS ${t} 이상에서만 사용할 수 있어요. 기기의 OS를 업데이트해 주세요.` : `${e != null ? "Android" : "iOS"} ${e != null ? e : t} 이상에서만 사용할 수 있어요.`;
}
function At(e) {
  const t = new Error(fo(e));
  return t.name = _t, t.code = _t, t;
}
function Eo(e) {
  return T(e);
}
function ho(e, t) {
  const { MIN_OS_VERSION: r, MIN_TOSS_APP_VERSION: n } = e;
  if (r == null) {
    if (!t()) throw Nt(n != null ? n : {});
    return;
  }
  if (r[m("platformOS")] == null) throw At(r);
  if (n != null && !Eo(n)) throw Nt(n);
  if (!t()) throw At(r);
}
function A(e, t) {
  const r = t != null ? () => m(t) : () => {
    var n;
    return ((n = e.isSupported) == null ? void 0 : n.call(e)) !== !1;
  };
  return Object.assign((...n) => (ho(e, r), e(...n)), e, { isSupported: r });
}
const _r = Object.assign((e) => p("fetchAlbumItems", e != null ? e : {}), { isSupported: () => m("isFetchAlbumItemsSupported") });
var Nr = class extends H {
  constructor() {
    super({
      methodName: "fetchContacts",
      message: "연락처 권한이 거부되었어요."
    });
  }
};
const Ar = q((e) => p("fetchContacts", e), {
  name: "contacts",
  access: "read"
}, Nr), So = Object.assign(() => p("getFoldableDisplayInfo"), {
  MIN_TOSS_APP_VERSION: {
    android: "5.283.0",
    ios: "5.282.0"
  },
  isSupported: () => m("isGetFoldableDisplayInfoSupported")
});
var Ze = class extends H {
  constructor() {
    super({
      methodName: "getCurrentLocation",
      message: "위치 권한이 거부되었어요."
    });
  }
};
let Io = /* @__PURE__ */ function(e) {
  return e[e.Lowest = 1] = "Lowest", e[e.Low = 2] = "Low", e[e.Balanced = 3] = "Balanced", e[e.High = 4] = "High", e[e.Highest = 5] = "Highest", e[e.BestForNavigation = 6] = "BestForNavigation", e;
}({});
const vr = q((e) => p("getCurrentLocation", e), {
  name: "geolocation",
  access: "access"
}, Ze);
var yr = class extends H {
  constructor() {
    super({
      methodName: "fetchAlbumPhotos",
      message: "사진첩 권한이 거부되었어요."
    });
  }
};
const br = q((e) => p("fetchAlbumPhotos", e != null ? e : {}), {
  name: "photos",
  access: "read"
}, yr);
function Pr() {
  return m("locale");
}
var Tr = class extends H {
  constructor() {
    super({
      methodName: "openCamera",
      message: "카메라 권한이 거부되었어요."
    });
  }
};
const wr = q((e) => p("openCamera", e != null ? e : {}), {
  name: "camera",
  access: "access"
}, Tr), $r = (e) => p("openURL", { url: e });
function Lr() {
  return m("platformOS");
}
const go = Object.assign(({ onEvent: e, onError: t }) => C("hingeStateChange", {
  onEvent: e,
  onError: t
}), {
  MIN_TOSS_APP_VERSION: {
    android: "5.283.0",
    ios: "5.282.0"
  },
  isSupported: () => m("isSubscribeHingeStateSupported")
}), Ve = Ze, Cr = Object.assign((e) => {
  let t = null, r = !1;
  return p("requestPermission", {
    name: "geolocation",
    access: "access"
  }).then((n) => {
    if (!r) {
      if (n === "denied") {
        e.onError(new Ve());
        return;
      }
      t = C("startUpdateLocation", {
        params: e.options,
        onEvent: e.onEvent,
        onError: (s) => {
          const c = new Ve();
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
}), Mr = (e) => p("generateHapticFeedback", e), Oo = {
  /**
  * 사용자 로케일 정보예요. 값을 못 가져오면 기본값은 `ko-KR`이에요.
  */
  get locale() {
    return Pr();
  },
  /**
  * 현재 플랫폼(`ios`/`android`) 정보예요.
  */
  get os() {
    return Lr();
  },
  /**
  * 앨범에서 사진 목록을 불러와요.
  * 기본값은 `maxCount=10`, `maxWidth=1024`, `base64=false`예요. 권한이 없으면 `FetchAlbumPhotosPermissionError`가 발생해요.
  */
  getPhotos: br,
  /**
  * 연락처 목록을 페이지 단위로 가져와요. `offset`은 첫 호출에 `0`, 이후 `nextOffset`을 사용해요.
  * 권한이 없으면 `FetchContactsPermissionError`가 발생해요.
  */
  getContacts: Ar,
  /**
  * 디바이스의 현재 위치를 한 번 조회해요. 지속 감지가 필요하면 `subscribeLocation`을 사용하세요.
  * 권한이 없으면 `GetCurrentLocationPermissionError`가 발생해요.
  */
  getLocation: vr,
  /**
  * 카메라를 실행해 촬영한 이미지를 `{ id, dataUri }`로 반환해요.
  * 기본값은 `base64=false`, `maxWidth=1024`예요. 권한이 없으면 `OpenCameraPermissionError`가 발생해요.
  */
  openCamera: wr,
  /**
  * 앨범에서 사진·동영상을 선택해 가져와요. 취소하면 빈 배열을 반환하고, `types`를 안 넘기면 사진만 선택돼요.
  * @since Toss - Android 5.261.0, iOS 5.261.0
  */
  getAlbumItems: A(_r, "isFetchAlbumItemsSupported"),
  /**
  * 폴더블 디스플레이인지와 조회한 순간의 힌지 상태를 `{ isFoldableDisplay, hingeState }`로 돌려줘요.
  * 상태 변화를 따라가려면 `Device.subscribeHingeState`를 쓰세요.
  * 토스앱이 Android 5.283.0, iOS 5.282.0보다 낮으면 `UNSUPPORTED_APP_VERSION` 에러를 던져요.
  * @since Toss - Android 5.283.0, iOS 5.282.0
  */
  getFoldableDisplayInfo: A(So, "isGetFoldableDisplayInfoSupported"),
  /**
  * 디바이스에 햅틱 진동을 일으켜요. `type`이 필수예요.
  */
  triggerHaptic: Mr,
  /**
  * 위치 변경을 계속 감지하고 콜백을 실행해요. 반환되는 cleanup 함수로 구독을 해제해야 해요.
  * `timeInterval`은 시스템 영향으로 지정값보다 길어질 수 있어요.
  * 권한이 없으면 `StartUpdateLocationPermissionError`가 발생해요.
  */
  subscribeLocation: Cr,
  /**
  * 힌지 상태 변화를 구독해요. 구독을 시작할 때 현재 상태로 `onEvent`가 한 번 실행되고,
  * 그 뒤로는 상태가 바뀔 때마다 실행돼요.
  * 힌지 상태를 감지할 수 없는 기기에서는 `{ available: false, angle: null, status: "unknown" }`이 한 번만 와요.
  * 화면을 벗어날 때 반환된 함수를 호출해 구독을 해제하세요.
  * 토스앱이 Android 5.283.0, iOS 5.282.0보다 낮으면 호출 즉시 `UNSUPPORTED_APP_VERSION` 에러를 던져요.
  * @since Toss - Android 5.283.0, iOS 5.282.0
  */
  subscribeHingeState: A(go, "isSubscribeHingeStateSupported"),
  /**
  * 지정한 URL을 기기의 기본 브라우저나 관련 앱에서 열어요.
  */
  openURL: $r
}, Vr = {
  /**
  * 현재 배포 ID를 가져와요. 개발 환경에서는 `'local'`이에요.
  *
  * @deprecated 이 함수는 더 이상 사용되지 않아요. `Environment.deploymentId`를 사용해주세요.
  */
  getDeploymentId: () => m("deploymentId")
};
function Dr() {
  return m("deviceId");
}
function Ur() {
  return m("operationalEnvironment");
}
const jr = () => p("getNetworkStatus"), Gr = Object.assign(async () => (await p("getServerTime")).serverTime, {
  MIN_TOSS_APP_VERSION: {
    android: "5.245.0",
    ios: "5.245.0"
  },
  isSupported: () => m("isGetServerTimeSupported")
});
function kr() {
  return m("groupId");
}
function Br() {
  return m("schemeUri");
}
const mo = (e) => p("openAppUpdateDialog", e != null ? e : {});
function Fr() {
  return m("tossAppVersion");
}
const Ro = {
  /**
  * 기기 고유 식별자예요.
  */
  get deviceId() {
    return Dr();
  },
  /**
  * 앱인토스 그룹 ID예요.
  */
  get groupId() {
    return kr();
  },
  /**
  * 운영 환경(`toss`/`sandbox`) 정보예요.
  */
  get environment() {
    return Ur();
  },
  /**
  * 토스 앱 버전 정보예요.
  */
  get tossAppVersion() {
    return Fr();
  },
  /**
  * 현재 배포 ID예요. 개발 환경에서는 `'local'`이에요.
  */
  get deploymentId() {
    return Vr.getDeploymentId();
  },
  /**
  * 앱에 처음 진입할 때 사용한 스킴 URL이에요. 이후 페이지 이동은 반영되지 않아요.
  */
  get initialURL() {
    return Br();
  },
  /**
  * 디바이스의 현재 네트워크 연결 상태를 가져와요.
  * `OFFLINE` | `WIFI` | `2G`–`5G` | `WWAN`(iOS) | `UNKNOWN`(Android) 중 하나예요.
  */
  getNetworkStatus: jr,
  /**
  * 토스 앱 서버의 현재 시간을 Unix timestamp(ms)로 가져와요. 디바이스 시계가 아니에요.
  * @since Toss - Android 5.245.0, iOS 5.245.0
  */
  getServerTime: A(Gr, "isGetServerTimeSupported"),
  /**
  * 토스 앱 업데이트를 안내하는 다이얼로그를 띄워요.
  * 사용자가 업데이트를 누르면 스토어의 토스 앱 화면으로 이동하고 `"update"`를, 닫으면 `"close"`를 반환해요.
  */
  openAppUpdateDialog: A(mo, "isOpenAppUpdateDialogSupported")
};
function _o() {
  return m("appsInTossGlobals");
}
const xr = Object.assign((e) => p("openPDFViewer", e), {
  MIN_TOSS_APP_VERSION: {
    android: "5.261.0",
    ios: "5.261.0"
  },
  isSupported: () => m("isOpenPDFViewerSupported")
}), vt = {
  android: "5.218.0",
  ios: "5.216.0"
}, Qe = Object.assign(async (e) => {
  if (!Qe.isSupported()) {
    console.warn("saveBase64Data is not supported in this app version");
    return;
  }
  await p("saveBase64Data", e);
}, {
  MIN_TOSS_APP_VERSION: vt,
  isSupported: () => T(vt)
}), No = {
  /**
  * Base64로 인코딩된 데이터를 지정한 파일 이름과 MIME 타입으로 기기에 저장해요.
  * `fileName`에는 확장자를 포함해야 해요.
  * @since Toss - Android 5.218.0, iOS 5.216.0
  */
  saveBase64: A(Qe),
  /**
  * Base64로 인코딩된 PDF 데이터를 네이티브 PDF 뷰어로 열어요. 뷰어를 닫으면 `'CLOSE'`를 반환해요.
  * @since Toss - Android 5.261.0, iOS 5.261.0
  */
  openPDFViewer: A(xr, "isOpenPDFViewerSupported")
}, yt = {
  android: "5.221.0",
  ios: "5.221.0"
}, et = Object.assign(async () => {
  if (et.isSupported())
    return p("getGameCenterGameProfile");
}, {
  MIN_TOSS_APP_VERSION: yt,
  isSupported: () => T(yt)
}), bt = {
  android: "5.221.0",
  ios: "5.221.0"
}, tt = Object.assign(async () => {
  if (tt.isSupported())
    return p("openGameCenterLeaderboard");
}, {
  MIN_TOSS_APP_VERSION: bt,
  isSupported: () => T(bt)
}), Pt = {
  android: "5.221.0",
  ios: "5.221.0"
}, rt = Object.assign(async (e) => {
  if (rt.isSupported())
    return p("submitGameCenterLeaderBoardScore", e);
}, {
  MIN_TOSS_APP_VERSION: Pt,
  isSupported: () => T(Pt)
}), Ao = (e) => C("gameInfoOverlayHidden", {
  onEvent: e.onEvent,
  onError: e.onError
}), vo = {
  /**
  * 게임센터 리더보드 웹뷰를 열어요.
  * @since Toss - Android 5.221.0, iOS 5.221.0
  */
  openLeaderboard: A(tt),
  /**
  * 사용자의 게임 점수를 토스게임센터 리더보드에 제출해요.
  * `score`는 실수형 숫자의 문자열이어야 해요. 예: `"123.45"`
  * @since Toss - Android 5.221.0, iOS 5.221.0
  */
  setLeaderboardScore: A(rt),
  /**
  * 토스게임센터 프로필 정보를 가져와요.
  * 프로필이 없으면 `statusCode: 'PROFILE_NOT_FOUND'`를 반환해요.
  * @since Toss - Android 5.221.0, iOS 5.221.0
  */
  getUserProfile: A(et),
  /**
  * 게임 정보 오버레이가 완전히 사라진 시점을 구독해요.
  * 반환되는 구독 해제 함수는 더 이상 이벤트가 필요하지 않을 때 호출하세요.
  */
  subscribeInfoOverlayHidden: Ao
}, Q = {
  android: "5.219.0",
  ios: "5.219.0"
}, Tt = {
  android: "5.234.0",
  ios: "5.231.0"
}, wt = {
  android: "5.231.0",
  ios: "5.231.0"
}, $t = {
  android: "5.233.0",
  ios: "5.233.0"
}, Lt = {
  android: "5.253.0",
  ios: "5.250.0"
}, ye = {
  android: "5.248.0",
  ios: "5.249.0"
}, yo = Object.assign((e) => p("completeProductGrant", e.params), {
  MIN_TOSS_APP_VERSION: $t,
  isSupported: () => T($t)
}), bo = Object.assign((e) => {
  var a;
  const t = () => {
  };
  if (!T(Q)) return t;
  const { options: r, onEvent: n, onError: s } = e, c = (a = r.sku) != null ? a : r.productId;
  if (!m("isRequestOneTimePurchaseSupported"))
    return p("iapCreateOneTimePurchaseOrder", { productId: c }).then((l) => {
      Promise.resolve(r.processProductGrant({ orderId: l.orderId })).then(() => {
        n({
          type: "success",
          data: l
        });
      }).catch((o) => {
        s(o);
      });
    }).catch((l) => {
      s(l);
    }), t;
  let i = !1;
  const u = (l) => {
    i || (i = !0, s(l));
  };
  return C("requestOneTimePurchase", {
    params: { sku: c },
    onEvent: async (l) => {
      if (l.type === "purchased") {
        let o;
        try {
          o = await r.processProductGrant({ orderId: l.data.orderId });
        } catch (f) {
          const _ = p("processProductGrant", {
            orderId: l.data.orderId,
            isProductGranted: !1
          }).catch(u);
          u(f), await _;
          return;
        }
        await p("processProductGrant", {
          orderId: l.data.orderId,
          isProductGranted: o
        }).catch(u);
      } else i || n(l);
    },
    onError: u
  });
}, {
  MIN_TOSS_APP_VERSION: Q,
  isSupported: () => T(Q)
}), Po = Object.assign((e) => {
  const t = () => {
  };
  if (!T(ye)) return t;
  const { options: r, onEvent: n, onError: s } = e;
  let c = !1;
  const i = (o) => {
    c || (c = !0, s(o));
  }, { sku: u, offerId: a, processProductGrant: l } = r;
  return C("requestSubscriptionPurchase", {
    params: {
      sku: u,
      offerId: a != null ? a : null
    },
    onEvent: async (o) => {
      if (o.type === "purchased") {
        let f;
        try {
          f = await l({
            orderId: o.data.orderId,
            subscriptionId: o.data.subscriptionId
          });
        } catch (_) {
          const D = p("processProductGrant", {
            orderId: o.data.orderId,
            isProductGranted: !1
          }).catch(i);
          i(_), await D;
          return;
        }
        await p("processProductGrant", {
          orderId: o.data.orderId,
          isProductGranted: f
        }).catch(i);
      } else c || n(o);
    },
    onError: i
  });
}, {
  MIN_TOSS_APP_VERSION: ye,
  isSupported: () => T(ye)
}), To = Object.assign((e = {}) => p("getCompletedOrRefundedOrders", e), {
  MIN_TOSS_APP_VERSION: wt,
  isSupported: () => T(wt)
}), wo = Object.assign(() => p("getPendingOrders"), {
  MIN_TOSS_APP_VERSION: Tt,
  isSupported: () => T(Tt)
}), $o = Object.assign(() => p("iapGetProductItemList"), {
  MIN_TOSS_APP_VERSION: Q,
  isSupported: () => T(Q)
}), Lo = Object.assign((e) => p("getSubscriptionInfo", e), {
  MIN_TOSS_APP_VERSION: Lt,
  isSupported: () => T(Lt)
}), Co = {
  /**
  * 단건 인앱결제 주문서 페이지로 이동해요.
  * 반환되는 cleanup 함수는 결제 흐름이 끝나면 반드시 호출해야 해요.
  * 상품 식별자는 `sku`를 사용하세요. (`productId`는 deprecated)
  * @since Toss - Android 5.219.0, iOS 5.219.0
  */
  createOneTimePurchaseOrder: A(bo),
  /**
  * 구독 인앱결제 주문서 페이지로 이동해요.
  * 반환되는 cleanup 함수는 결제 흐름이 끝나면 반드시 호출해야 해요.
  * @since Toss - Android 5.248.0, iOS 5.249.0
  */
  createSubscriptionPurchaseOrder: A(Po),
  /**
  * 구매 가능한 상품 목록을 가져와요.
  * @since Toss - Android 5.219.0, iOS 5.219.0
  */
  getProductItemList: A($o),
  /**
  * 결제는 완료됐지만 상품이 아직 지급되지 않은 주문 목록을 가져와요.
  * @since Toss - Android 5.234.0, iOS 5.231.0
  */
  getPendingOrders: A(wo),
  /**
  * 완료·환불된 주문 목록을 가져와요. `hasNext` / `nextKey`로 페이지네이션해요.
  * @since Toss - Android 5.231.0, iOS 5.231.0
  */
  getCompletedOrRefundedOrders: A(To),
  /**
  * 상품 지급 완료를 앱에 알려요. `{ params: { orderId } }` 형태이며, 지급 완료 여부(boolean)를 반환해요.
  * @since Toss - Android 5.233.0, iOS 5.233.0
  */
  completeProductGrant: A(yo),
  /**
  * 구독 주문의 현재 상태 정보를 가져와요. `{ params: { orderId } }` 형태예요.
  * @since Toss - Android 5.253.0, iOS 5.250.0
  */
  getSubscriptionInfo: A(Lo)
}, Mo = "ait:web-storage-migration:callback", Vo = 6e4;
function Do() {
  const e = `${Mo}:${crypto.randomUUID()}`;
  return new Promise((t, r) => {
    const n = () => {
      clearTimeout(c), window.removeEventListener(e, i);
    }, s = (u) => {
      n(), r(u instanceof Error ? u : new Error(String(u)));
    }, c = setTimeout(() => {
      s(/* @__PURE__ */ new Error("Web storage 요청 시간이 초과됐어요."));
    }, Vo), i = (u) => {
      const a = u.detail;
      if (n(), a.type === "error") {
        r(new Error(a.message));
        return;
      }
      t({
        previous: a.previous,
        current: a.current
      });
    };
    window.addEventListener(e, i);
    try {
      p("requestWebStorageMigration", { callbackEventName: e }).catch(s);
    } catch (u) {
      s(u);
    }
  });
}
const Uo = { getOriginStorage: Do };
function jo(e) {
  return p("addAccessoryButton", {
    id: "navigation-bar-accessory-button",
    accessibilityLabel: e.accessibilityLabel,
    icon: e.icon
  });
}
function Go() {
  return p("removeAccessoryButton");
}
const ko = (e) => p("setNavigationBarOptions", e), Bo = (e) => {
  var t;
  return C("navigationAccessoryEvent", {
    onEvent: () => e.onEvent(),
    onError: (t = e.onError) != null ? t : () => {
    }
  });
}, Hr = {
  /**
  * 네비게이션 바에 액세서리 버튼을 추가해요.
  * `NavigationBar.subscribeAccessoryButton`으로 클릭 이벤트를 구독해요.
  */
  addAccessoryButton: jo,
  /**
  * `NavigationBar.addAccessoryButton`으로 추가한 액세서리 버튼을 제거해요.
  */
  removeAccessoryButton: Go,
  /**
  * 액세서리 버튼 클릭을 구독해요.
  * 반환되는 함수를 호출하면 구독을 해제해요.
  */
  subscribeAccessoryButton: Bo,
  /**
  * 네비게이션 바 버튼·타이틀·투명·배경색·테마를 바꿔요.
  * 넘긴 필드만 반영하고, 생략한 필드는 직전에 적용된 값을 유지해요.
  */
  setOptions: ko
}, Ct = {
  android: "5.255.0",
  ios: "5.255.0"
}, Wr = Object.assign((e) => C("requestNotificationAgreement", {
  params: e.options,
  onEvent: (t) => e.onEvent(t),
  onError: (t) => {
    e.onError(t);
  }
}), {
  MIN_TOSS_APP_VERSION: Ct,
  isSupported: () => T(Ct)
}), Fo = {
  /**
  * 알림 동의 화면을 요청하고, 동의 결과를 콜백으로 전달해요.
  * `templateCode`는 콘솔 스마트발송 템플릿 코드예요. 반환되는 cleanup 함수로 콜백을 해제해야 해요.
  * @since Toss - Android 5.255.0, iOS 5.255.0
  */
  requestAgreement: A(Wr)
};
function xo(e) {
  return p("getPermission", e);
}
function Ho(e) {
  return p("openPermissionDialog", e);
}
function Wo(e) {
  return p("requestPermission", e);
}
const Xr = {
  android: "5.232.0",
  ios: "5.232.0"
};
function Mt() {
  return T(Xr);
}
function Xo(e) {
  return typeof e == "object" && e !== null && "code" in e && typeof e.code == "string" && "message" in e && typeof e.message == "string";
}
const ee = Object.assign(async (e) => {
  if (Mt())
    try {
      const t = await p("grantPromotionReward", e);
      return t.key ? t : "ERROR";
    } catch (t) {
      return Xo(t) ? {
        errorCode: t.code,
        message: t.message
      } : "ERROR";
    }
}, {
  MIN_TOSS_APP_VERSION: Xr,
  isSupported: Mt
}), Kr = {
  android: "5.223.0",
  ios: "5.223.0"
};
function Vt() {
  return T(Kr);
}
const qr = Object.assign((e) => Vt() ? C("contactsViral", {
  params: e.options,
  onEvent: e.onEvent,
  onError: (t) => e.onError(t)
}) : () => {
}, {
  MIN_TOSS_APP_VERSION: Kr,
  isSupported: Vt
});
function Dt(e, t) {
  const r = new Error(t);
  return r.name = e, r.code = e, r;
}
const Ko = {
  /**
  * 프로모션 코드를 사용해 유저에게 리워드를 지급해요. 성공 시 `{ key }`를 반환해요.
  * 지급 실패면 실패 코드(`error.code`)를 담은 에러를, 알 수 없는 오류면 `UNKNOWN_ERROR`를 throw해요.
  * @since Toss - Android 5.232.0, iOS 5.232.0
  */
  grantReward: A(Object.assign(async (e) => {
    const t = await ee({ params: e });
    if (t === "ERROR" || t === void 0) throw Dt("UNKNOWN_ERROR", "리워드 지급 중 알 수 없는 오류가 발생했어요.");
    if ("errorCode" in t) throw Dt(t.errorCode, t.message);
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
  openContactsInvite: A(qr)
}, zr = Object.assign(() => p("requestMiniAppReview"), {
  MIN_TOSS_APP_VERSION: {
    android: "5.253.0",
    ios: "5.253.0"
  },
  isSupported: () => m("isRequestReviewSupported")
}), qo = {
  /**
  * 유저에게 미니앱 리뷰를 요청해요.
  * @since Toss - Android 5.253.0, iOS 5.253.0
  */
  request: A(zr, "isRequestReviewSupported")
}, zo = (e) => C("safeAreaInsetsChange", {
  onEvent: e.onEvent,
  onError: () => {
  }
}), Yr = {
  /**
  * 현재 Safe Area insets(top/bottom/left/right)를 동기로 반환해요.
  */
  get: () => m("safeAreaInsets"),
  /**
  * Safe Area insets 변경을 구독해요. insets가 바뀔 때만 이벤트가 발생해요.
  * 반환되는 구독 해제 함수는 언마운트 시 호출하세요.
  */
  subscribe: zo
};
function Yo() {
  return m("safeAreaInsets");
}
const Jo = Yr, Jr = () => p("closeView"), Zr = (e) => p("setScreenAwakeMode", e), Qr = (e) => p("setIosSwipeGestureEnabled", e), Ut = {
  android: "5.215.0",
  ios: "5.215.0"
}, nt = Object.assign(async (e) => {
  if (nt.isSupported())
    return p("setDeviceOrientation", e);
}, {
  MIN_TOSS_APP_VERSION: Ut,
  isSupported: () => T(Ut)
}), en = (e) => p("setSecureScreen", e), Zo = {
  /**
  * 현재 화면을 닫아요.
  */
  close: Jr,
  /**
  * 화면이 항상 켜져 있도록 설정하거나 해제해요. 앱 전체에 영향을 주므로 화면을 벗어날 때 이전 상태로 복구하세요.
  * 앱을 벗어나면 항상 켜짐 모드가 풀릴 수 있어요.
  */
  setAwakeMode: Zr,
  /**
  * 화면 캡쳐를 차단하거나 허용해요. `{ enabled: true }`면 차단, `false`면 허용이에요.
  */
  setSecure: en,
  /**
  * iOS에서 화면을 스와이프해 뒤로가기하는 기능을 켜거나 꺼요. 옵션 키는 `isEnabled`예요.
  */
  setIosSwipeBack: Qr,
  /**
  * 기기 화면 방향을 `'portrait'` 또는 `'landscape'`로 설정해요. 앱 전체에 영향을 주므로 화면을 벗어날 때 복구하세요.
  * @since Toss - Android 5.215.0, iOS 5.215.0
  */
  setOrientation: A(nt)
}, Qo = {
  android: "5.240.0",
  ios: "5.239.0"
};
async function tn(e, t) {
  if (!T(Qo)) return await ei(e);
  const { shareLink: r } = await p("getTossShareLink", {
    url: e,
    ogImageUrl: t
  });
  return r;
}
async function ei(e) {
  const { shareLink: t } = await p("getTossShareLink", {}), r = new URL(t);
  return r.searchParams.set("deep_link_value", e), r.searchParams.set("af_dp", e), r.toString();
}
const rn = (e) => p("share", e), ti = {
  /**
  * 지정한 경로를 토스 앱에서 열 수 있는 공유 링크를 만들어요.
  * `path`는 `intoss://`로 시작하는 딥링크여야 해요. `ogImageUrl`은 토스앱 Android `5.240.0`, iOS `5.239.0` 이상에서만 동작해요.
  */
  createLink: ({ path: e, ogImageUrl: t }) => tn(e, t),
  /**
  * 네이티브 공유 시트를 열어 메시지를 공유해요.
  */
  sendMessage: rn
}, ri = () => p("clearStorage"), ni = (e) => p("getStorageItem", { key: e }), si = Object.assign((e) => p("getStorageItems", { keys: e }), { MIN_TOSS_APP_VERSION: {
  android: "5.270.0",
  ios: "5.270.0"
} }), oi = (e) => p("removeStorageItem", { key: e }), ii = (e, t) => p("setStorageItem", {
  key: e,
  value: t
}), ai = Object.assign((e) => p("setStorageItems", { items: e }), { MIN_TOSS_APP_VERSION: {
  android: "5.270.0",
  ios: "5.270.0"
} }), ci = {
  /**
  * 로컬 저장소에서 문자열 값을 가져와요. 값이 없으면 `null`을 반환해요.
  */
  getItem: ni,
  /**
  * 로컬 저장소에서 여러 문자열 값을 한 번에 가져와요. 저장되지 않은 키의 값은 `null`이에요.
  * @since Toss - Android 5.270.0, iOS 5.270.0
  */
  getItems: A(si, "isGetStorageItemsSupported"),
  /**
  * 로컬 저장소에 문자열 값을 저장해요. 앱이 종료되어도 유지돼요.
  */
  setItem: ii,
  /**
  * 로컬 저장소에 여러 문자열 값을 한 번에 저장해요.
  * @since Toss - Android 5.270.0, iOS 5.270.0
  */
  setItems: A(ai, "isSetStorageItemsSupported"),
  /**
  * 특정 키의 값을 삭제해요.
  */
  removeItem: oi,
  /**
  * 로컬 저장소의 모든 값을 삭제해요.
  */
  clearItems: ri
}, jt = {
  android: "5.237.0",
  ios: "5.237.0"
}, st = Object.assign(async () => {
  if (st.isSupported())
    return p("getIsTossLoginIntegratedService");
}, {
  MIN_TOSS_APP_VERSION: jt,
  isSupported: () => T(jt)
}), nn = () => p("appLogin"), Gt = {
  android: "5.233.0",
  ios: "5.233.0"
}, ot = Object.assign(async (e) => {
  if (!ot.isSupported()) {
    console.warn("appsInTossSignTossCert is not supported in this app version");
    return;
  }
  await p("appsInTossSignTossCert", e);
}, {
  MIN_TOSS_APP_VERSION: Gt,
  isSupported: () => T(Gt)
}), ui = {
  /**
  * 토스 인증으로 로그인해요. 로그인이 완료되면 다시 토스 앱으로 이동해요.
  * 반환된 `authorizationCode`와 `referrer`는 서버로 전달해야 해요.
  */
  login: nn,
  /**
  * 유저가 토스 로그인을 연동했는지 여부를 확인해요.
  * 토스 로그인을 쓰지 않는 미니앱에서 호출하면 설정 오류로 throw될 수 있어요.
  * @since Toss - Android 5.237.0, iOS 5.237.0
  */
  isIntegrated: A(st),
  /**
  * 토스 인증서를 사용해 서명해요. 본인확인·간편인증·전자서명의 `txId`가 필요해요.
  * @since Toss - Android 5.233.0, iOS 5.233.0
  */
  sign: A(ot)
};
function De(e) {
  return p("checkoutPayment", e.params);
}
const li = {
  android: "5.256.0",
  ios: "5.256.0"
};
function kt() {
  return m("isRequestTossPayPaysBillingSupported");
}
function sn(e) {
  return p("requestTossPayPaysBilling", e.params);
}
const Ue = Object.assign(async (e) => {
  if (!kt()) {
    console.warn("requestTossPayPaysBilling is not supported in this app version");
    return;
  }
  return sn(e);
}, {
  MIN_TOSS_APP_VERSION: li,
  isSupported: kt
}), di = {
  /**
  * 토스페이 결제창을 띄우고 사용자 인증을 수행해요.
  * 결제창을 통해 사용자 인증만 하며, 실제 결제 처리는 인증 성공 후 서버에서 별도로 해야 해요.
  * `payToken`이 필요하며 `{ success, reason? }`를 반환해요.
  */
  authorize: (e) => De({ params: e }),
  /**
  * 토스페이 정기결제창을 띄우고 사용자 인증을 수행해요.
  * 결제창을 통해 사용자 인증만 하며, 실제 결제 처리는 인증 성공 후 서버에서 별도로 해야 해요.
  * `wrappedToken`이 필요하며 `{ success, reason? }`를 반환해요.
  * @since Toss - Android 5.256.0, iOS 5.256.0
  */
  authorizeSubscription: A(Object.assign(async (e) => await sn({ params: e }), { MIN_TOSS_APP_VERSION: Ue.MIN_TOSS_APP_VERSION }), "isRequestTossPayPaysBillingSupported"),
  /**
  * @deprecated TossPay.authorize를 사용해주세요
  */
  checkoutPayment: De,
  /**
  * @deprecated TossPay.authorizeSubscription을 사용해주세요
  */
  requestTossPayPaysBilling: Ue
}, pi = {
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
}, Bt = Object.assign((e) => p("getAppsInTossTransferResult", e), { MIN_TOSS_APP_VERSION: {
  android: "5.277.0",
  ios: "5.277.0"
} }), Ft = Object.assign((e) => p("startAppsInTossTransfer", e != null ? e : {}), { MIN_TOSS_APP_VERSION: {
  android: "5.277.0",
  ios: "5.277.0"
} }), fi = /* @__PURE__ */ new Map([
  ["4300", "TRANSFER_NOT_FOUND"],
  ["4301", "SERVICE_UNAVAILABLE"],
  ["4302", "FEATURE_NOT_APPROVED"],
  ["4303", "INVALID_PARAMS"],
  ["4304", "ISSUE_REJECTED"],
  ["INVALID_REQUEST", "INVALID_PARAMS"]
]);
function xt(e) {
  var s;
  const t = e instanceof Error ? e : new Error(String(e)), r = "code" in t ? t.code : void 0, n = (s = fi.get(String(r))) != null ? s : "UNKNOWN_ERROR";
  throw Object.assign(new Error(t.message, { cause: t }), {
    name: n,
    code: n
  });
}
const Ei = {
  /**
  * 토스 송금 화면을 열어요. 금액과 입금처를 생략하면 사용자가 송금 화면에서 직접 입력해요.
  * 응답의 `success`는 사용자가 송금 화면을 끝까지 진행했는지 여부이고 최종 송금 상태는 `Transfer.getResult`로 확인해요.
  * 실패하면 `SERVICE_UNAVAILABLE`·`FEATURE_NOT_APPROVED`·`INVALID_PARAMS`·`ISSUE_REJECTED` 코드를, 알 수 없는 오류면 `UNKNOWN_ERROR`를 담은 에러를 던져요.
  * @since Toss - Android 5.277.0, iOS 5.277.0
  */
  request: A(Object.assign((e) => Ft(e).catch(xt), { MIN_TOSS_APP_VERSION: Ft.MIN_TOSS_APP_VERSION }), "isStartAppsInTossTransferSupported"),
  /**
  * 송금 결과를 조회해요. 지연이체(`PENDING`) 추적과 화면 재진입 복구에 써요.
  * 거래를 찾을 수 없으면 `TRANSFER_NOT_FOUND` 코드를 담은 에러를 던져요.
  * @since Toss - Android 5.277.0, iOS 5.277.0
  */
  getResult: A(Object.assign((e) => Bt(e).catch(xt), { MIN_TOSS_APP_VERSION: Bt.MIN_TOSS_APP_VERSION }), "isStartAppsInTossTransferSupported"),
  /**
  * 송금 입금처 기관 코드(금융결제원 기관코드)예요. `Transfer.request`의 `depositBankCode`에 넣어요.
  * 유효성은 송금 시점에 최종 판정돼요.
  */
  bankCodes: pi
}, Ht = {
  android: "5.232.0",
  ios: "5.232.0"
}, X = Object.assign(async () => {
  if (X.isSupported())
    try {
      const e = await p("getAnonymousKey");
      return e.type === "HASH" ? e : "ERROR";
    } catch {
      return "ERROR";
    }
}, {
  MIN_TOSS_APP_VERSION: Ht,
  isSupported: () => T(Ht)
}), it = Object.assign(async (e) => {
  if (it.isSupported())
    return await p("getConsentedUserData", e);
}, {
  MIN_TOSS_APP_VERSION: {
    android: "5.264.0",
    ios: "5.264.0"
  },
  isSupported: () => m("isGetConsentedUserDataSupported")
}), on = Object.assign(async (e) => await p("getDeclaredAgeRange", e), {
  MIN_TOSS_APP_VERSION: { ios: "5.266.0" },
  MIN_OS_VERSION: { ios: "26.0" },
  isSupported: () => m("isGetDeclaredAgeRangeSupported")
}), hi = () => p("createAnonymousKeyAuthCode");
function Si(e) {
  const t = new Error(e);
  return t.name = "UNKNOWN_ERROR", t.code = "UNKNOWN_ERROR", t;
}
const Ii = {
  /**
  * 익명 사용자 키를 받기 위한 일회용 인증 코드를 발급해요.
  * 반환된 `code`를 파트너사 서버로 보내 교환하면 `hash`를 받을 수 있어요.
  * 코드는 일회용이며 `expiresIn`(초) 안에 써야 해요.
  * 교환으로 받은 `hash`는 `User.getAnonymousKey`의 `hash`와 같은 값이에요.
  */
  createAnonymousKeyAuthCode: hi,
  /**
  * 미니앱에서 사용자의 고유 키를 가져와요. 성공 시 `{ type: 'HASH', hash }`를 반환해요.
  * 앱 버전이 부족하면 `UNSUPPORTED_APP_VERSION`, 알 수 없는 오류면 `UNKNOWN_ERROR`를 throw해요.
  * @since Toss - Android 5.232.0, iOS 5.232.0
  */
  getAnonymousKey: A(Object.assign(async () => {
    const e = await X();
    if (e === "ERROR") throw Si("사용자 키 조회 중 알 수 없는 오류가 발생했어요.");
    return e;
  }, {
    isSupported: X.isSupported,
    MIN_TOSS_APP_VERSION: X.MIN_TOSS_APP_VERSION
  })),
  /**
  * 사용자 동의 기반 데이터를 요청해요. `consentedUserDataKey`가 필요하고, 동의가 필요하면 약관 웹뷰를 띄워요.
  * @since Toss - Android 5.264.0, iOS 5.264.0
  */
  getConsentedData: A(it, "isGetConsentedUserDataSupported"),
  /**
  * iOS에서 선언된 연령 범위를 조회해요. iOS 26 이상과 토스앱 5.266.0 이상이 필요하고, `{ ageGates: number[] }`를 넘기세요.
  * OS 버전이 부족하면 `UNSUPPORTED_OS_VERSION`, 토스앱 버전이 부족하면 `UNSUPPORTED_APP_VERSION` 에러를 던져요.
  * @since Toss - iOS 5.266.0, OS - iOS 26.0
  */
  getDeclaredAgeRange: A(on, "isGetDeclaredAgeRangeSupported")
}, gi = (e) => p("getViralCampaign", e), Oi = (e) => p("shareViralCampaign", e), mi = (e) => p("trackViral", e), Ri = {
  /**
  * 바이럴 캠페인 정보를 조회해요.
  */
  getCampaign: gi,
  /**
  * 바이럴 캠페인을 카카오톡으로 공유해요.
  */
  share: Oi,
  /**
  * 바이럴 캠페인 보상 지급 시점을 기록해요.
  */
  track: mi
};
function at() {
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
const _i = at(), Ni = at(), Ai = (e) => C("onVisibilityChangedByTransparentServiceWeb", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), vi = at(), yi = {
  /** @deprecated `NavigationBar.addAccessoryButton`을 사용해주세요. */
  addAccessoryButton: (e) => p("addAccessoryButton", {
    id: e.id,
    accessibilityLabel: e.title,
    icon: e.icon
  }),
  /** @deprecated `NavigationBar.removeAccessoryButton`을 사용해주세요. */
  removeAccessoryButton: Hr.removeAccessoryButton
}, bi = X, Pi = ee, Ti = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  Accuracy: Io,
  Analytics: uo,
  Clipboard: lo,
  Device: Oo,
  Environment: Ro,
  FetchAlbumPhotosPermissionError: yr,
  FetchContactsPermissionError: Nr,
  File: No,
  Game: vo,
  GetClipboardTextPermissionError: gr,
  GetCurrentLocationPermissionError: Ze,
  GoogleAdMob: oo,
  IAP: Co,
  Migration: Uo,
  NavigationBar: Hr,
  Notification: Fo,
  OpenCameraPermissionError: Tr,
  PermissionError: H,
  Promotion: Ko,
  Review: qo,
  SafeArea: Yr,
  SafeAreaInsets: Jo,
  Screen: Zo,
  SetClipboardTextPermissionError: mr,
  Share: ti,
  StartUpdateLocationPermissionError: Ve,
  Storage: ci,
  TossAds: Ir,
  TossAuth: ui,
  TossPay: di,
  Transfer: Ei,
  User: Ii,
  Viral: Ri,
  appLogin: nn,
  appsInTossEvent: _i,
  appsInTossSignTossCert: ot,
  checkoutPayment: De,
  closeView: Jr,
  contactsViral: qr,
  createAsyncBridge: Ks,
  createConstantBridge: qs,
  createEventBridge: zs,
  env: Vr,
  eventLog: ie,
  fetchAlbumItems: _r,
  fetchAlbumPhotos: br,
  fetchContacts: Ar,
  generateHapticFeedback: Mr,
  getAnonymousKey: X,
  getAppsInTossGlobals: _o,
  getClipboardText: Or,
  getConsentedUserData: it,
  getCurrentLocation: vr,
  getDeclaredAgeRange: on,
  getDeviceId: Dr,
  getGameCenterGameProfile: et,
  getGroupId: kr,
  getIsTossLoginIntegratedService: st,
  getLocale: Pr,
  getNetworkStatus: jr,
  getOperationalEnvironment: Ur,
  getPermission: xo,
  getPlatformOS: Lr,
  getSafeAreaInsets: Yo,
  getSchemeUri: Br,
  getServerTime: Gr,
  getTossAppVersion: Fr,
  getTossShareLink: tn,
  getUserKeyForGame: bi,
  graniteEvent: Ni,
  grantPromotionReward: ee,
  grantPromotionRewardForGame: Pi,
  isMinVersionSupported: T,
  loadFullScreenAd: Ce,
  onVisibilityChangedByTransparentServiceWeb: Ai,
  openCamera: wr,
  openGameCenterLeaderboard: tt,
  openPDFViewer: xr,
  openPermissionDialog: Ho,
  openURL: $r,
  partner: yi,
  requestNotificationAgreement: Wr,
  requestPermission: Wo,
  requestReview: zr,
  requestTossPayPaysBilling: Ue,
  saveBase64Data: Qe,
  setClipboardText: Rr,
  setDeviceOrientation: nt,
  setIosSwipeGestureEnabled: Qr,
  setScreenAwakeMode: Zr,
  setSecureScreen: en,
  share: rn,
  showFullScreenAd: Me,
  startUpdateLocation: Cr,
  submitGameCenterLeaderBoardScore: rt,
  tdsEvent: vi
}, Symbol.toStringTag, { value: "Module" })), Wt = "ait.v2.live.348a87c4db6544a0", W = "ait.v2.live.0f4f57b7c86c4826";
function te(e) {
  return typeof e == "string" && e.indexOf("ait.") === 0;
}
function je(e) {
  try {
    return !!(e && typeof e.isSupported == "function" && e.isSupported());
  } catch {
    return !1;
  }
}
const Ge = /* @__PURE__ */ function() {
  let e = !1, t = !1;
  function r() {
    if (te(W) && !(e || t) && je(Ce)) {
      t = !0;
      try {
        Ce({
          options: { adGroupId: W },
          onEvent: (i) => {
            t = !1, i && i.type === "loaded" && (e = !0);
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
    return te(W) && e && je(Me);
  }
  function s(i) {
    const u = typeof i == "function" ? i : function() {
    };
    if (!n()) {
      u(!1);
      return;
    }
    let a = !1;
    const l = (o) => {
      a || (a = !0, e = !1, u(o), r());
    };
    try {
      Me({
        options: { adGroupId: W },
        onEvent: (o) => {
          const f = o && o.type;
          f === "dismissed" ? l(!0) : f === "failedToShow" && l(!1);
        },
        onError: () => l(!1)
      });
    } catch {
      l(!1);
    }
  }
  function c() {
    return te(W) && e;
  }
  return { preload: r, show: s, ready: c };
}(), ge = /* @__PURE__ */ function() {
  let e = null;
  function t() {
    const i = document.getElementById("adSlot");
    if (!i) return;
    const u = Math.ceil(i.getBoundingClientRect().height);
    u > 0 ? (document.body.style.setProperty("--ad-h", u + 8 + "px"), document.body.classList.contains("has-ad") || document.body.classList.add("has-ad")) : document.body.classList.contains("has-ad") && (document.body.classList.remove("has-ad"), document.body.style.removeProperty("--ad-h"));
  }
  function r(i) {
    if (!(e || typeof ResizeObserver != "function"))
      try {
        e = new ResizeObserver(t), e.observe(i);
      } catch {
        e = null;
      }
  }
  function n() {
    const i = document.getElementById("adSlot");
    i && (i.classList.remove("on"), document.body.classList.remove("has-ad"), document.body.style.removeProperty("--ad-h"));
  }
  function s() {
    const i = document.getElementById("adSlot");
    i && (i.classList.add("on"), t(), [80, 300, 900, 1600].forEach((u) => setTimeout(t, u)), r(i));
  }
  function c() {
    const i = document.getElementById("adSlot");
    if (!i || !te(Wt)) return;
    const u = Ti && Ir;
    if (!(!u || !u.initialize || !je(u.initialize)))
      try {
        u.initialize({
          callbacks: {
            onInitialized: () => {
              try {
                u.attachBanner(Wt, i, {
                  theme: "dark",
                  tone: "grey",
                  variant: "card",
                  callbacks: { onAdRendered: s, onAdFailedToRender: n, onNoFill: n }
                });
              } catch {
                n();
              }
            },
            onInitializationFailed: n
          }
        });
      } catch {
        n();
      }
  }
  return { init: c, measure: t };
}();
window.addEventListener("resize", () => ge.measure());
window.addEventListener("orientationchange", () => ge.measure());
window.SpotAds = {
  isReady() {
    return te(W);
  },
  /* 전면 광고가 실제로 준비돼 있을 때만 true — 이때만 사전 안내(CTA)를 띄운다 */
  ready() {
    return Ge.ready();
  },
  /* 배너 높이를 다시 재서 바닥 여백(--ad-h)을 맞춘다 (회전·늦은 렌더 대응) */
  syncBanner() {
    ge.measure();
  },
  /* 힌트 버튼: 광고를 못 띄우면 곧바로 힌트를 보여 준다 */
  hint(e) {
    const t = typeof e == "function" ? e : function() {
    };
    try {
      Ge.show(() => t());
    } catch {
      t();
    }
  }
};
function Xt() {
  ge.init(), Ge.preload();
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", Xt) : Xt();
