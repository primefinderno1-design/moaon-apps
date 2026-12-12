const gr = {
  lang: void 0,
  message: void 0,
  abortEarly: void 0,
  abortPipeEarly: void 0
};
// @__NO_SIDE_EFFECTS__
function yt(e) {
  return gr;
}
let he;
// @__NO_SIDE_EFFECTS__
function Nr(e) {
  return he == null ? void 0 : he.get(e);
}
let Se;
// @__NO_SIDE_EFFECTS__
function mr(e) {
  return Se == null ? void 0 : Se.get(e);
}
let Ie;
// @__NO_SIDE_EFFECTS__
function Pr(e, t) {
  var r;
  return (r = Ie == null ? void 0 : Ie.get(e)) == null ? void 0 : r.get(t);
}
// @__NO_SIDE_EFFECTS__
function we(e) {
  var r, s, n;
  const t = typeof e;
  return t === "string" ? `"${e}"` : t === "number" || t === "bigint" || t === "boolean" ? `${e}` : t === "object" || t === "function" ? (n = e && ((s = (r = Object.getPrototypeOf(e)) == null ? void 0 : r.constructor) == null ? void 0 : s.name)) != null ? n : "null" : t;
}
function x(e, t, r, s, n) {
  var E, g, D, G, p, P, A, b;
  const c = n && "input" in n ? n.input : r.value, o = (g = (E = n == null ? void 0 : n.expected) != null ? E : e.expects) != null ? g : null, l = (D = n == null ? void 0 : n.received) != null ? D : /* @__PURE__ */ we(c), a = {
    kind: e.kind,
    type: e.type,
    input: c,
    expected: o,
    received: l,
    message: `Invalid ${t}: ${o ? `Expected ${o} but r` : "R"}eceived ${l}`,
    requirement: e.requirement,
    path: n == null ? void 0 : n.path,
    issues: n == null ? void 0 : n.issues,
    lang: s.lang,
    abortEarly: s.abortEarly,
    abortPipeEarly: s.abortPipeEarly
  }, u = e.kind === "schema", i = (b = (A = (P = (p = (G = n == null ? void 0 : n.message) != null ? G : e.message) != null ? p : /* @__PURE__ */ Pr(e.reference, a.lang)) != null ? P : u ? /* @__PURE__ */ mr(a.lang) : null) != null ? A : s.message) != null ? b : /* @__PURE__ */ Nr(a.lang);
  i !== void 0 && (a.message = typeof i == "function" ? i(a) : i), u && (r.typed = !1), r.issues ? r.issues.push(a) : r.issues = [a];
}
// @__NO_SIDE_EFFECTS__
function Ar(e, t) {
  return e === t || Number.isNaN(e) && Number.isNaN(t);
}
// @__NO_SIDE_EFFECTS__
function vr(e, t) {
  return Object.prototype.hasOwnProperty.call(e, t) && t !== "__proto__" && t !== "prototype" && t !== "constructor";
}
// @__NO_SIDE_EFFECTS__
function yr(e, t) {
  var s;
  const r = [...new Set(e)];
  return r.length > 1 ? `(${r.join(` ${t} `)})` : (s = r[0]) != null ? s : "never";
}
function B(e) {
  return e["~standard"] = {
    version: 1,
    vendor: "valibot",
    validate: (t) => e["~run"]({ value: t }, /* @__PURE__ */ yt())
  }, e;
}
// @__NO_SIDE_EFFECTS__
function bt(e, t, r) {
  return typeof e.fallback == "function" ? e.fallback(t, r) : e.fallback;
}
// @__NO_SIDE_EFFECTS__
function Le(e, t, r) {
  return typeof e.default == "function" ? e.default(t, r) : e.default;
}
// @__NO_SIDE_EFFECTS__
function $t(e, t) {
  return B({
    kind: "schema",
    type: "literal",
    reference: $t,
    expects: /* @__PURE__ */ we(e),
    async: !1,
    literal: e,
    message: t,
    "~run"(r, s) {
      return /* @__PURE__ */ Ar(r.value, this.literal) ? r.typed = !0 : x(this, "type", r, s), r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Tt(e, t) {
  return B({
    kind: "schema",
    type: "loose_object",
    reference: Tt,
    expects: "Object",
    async: !1,
    entries: e,
    message: t,
    "~run"(r, s) {
      var c;
      const n = r.value;
      if (n && typeof n == "object") {
        r.typed = !0, r.value = {};
        for (const o in this.entries) {
          const l = this.entries[o], a = o in n;
          if (a || (l.type === "exact_optional" || l.type === "optional" || l.type === "nullish") && l.default !== void 0) {
            const u = a ? n[o] : /* @__PURE__ */ Le(l), i = l["~run"]({ value: u }, s);
            if (i.issues) {
              const E = {
                type: "object",
                origin: "value",
                input: n,
                key: o,
                value: u
              };
              for (const g of i.issues)
                g.path ? g.path.unshift(E) : g.path = [E], (c = r.issues) == null || c.push(g);
              if (r.issues || (r.issues = i.issues), s.abortEarly) {
                r.typed = !1;
                break;
              }
            }
            i.typed || (r.typed = !1), r.value[o] = i.value;
          } else if (l.fallback !== void 0) r.value[o] = /* @__PURE__ */ bt(l);
          else if (l.type !== "exact_optional" && l.type !== "optional" && l.type !== "nullish" && (x(this, "key", r, s, {
            input: void 0,
            expected: `"${o}"`,
            path: [{
              type: "object",
              origin: "key",
              input: n,
              key: o,
              value: n[o]
            }]
          }), s.abortEarly))
            break;
        }
        if (!r.issues || !s.abortEarly)
          for (const o in n) /* @__PURE__ */ vr(n, o) && !Object.prototype.hasOwnProperty.call(this.entries, o) && (r.value[o] = n[o]);
      } else x(this, "type", r, s);
      return r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function wt(e, t) {
  return B({
    kind: "schema",
    type: "object",
    reference: wt,
    expects: "Object",
    async: !1,
    entries: e,
    message: t,
    "~run"(r, s) {
      var c;
      const n = r.value;
      if (n && typeof n == "object") {
        r.typed = !0, r.value = {};
        for (const o in this.entries) {
          const l = this.entries[o], a = o in n;
          if (a || (l.type === "exact_optional" || l.type === "optional" || l.type === "nullish") && l.default !== void 0) {
            const u = a ? n[o] : /* @__PURE__ */ Le(l), i = l["~run"]({ value: u }, s);
            if (i.issues) {
              const E = {
                type: "object",
                origin: "value",
                input: n,
                key: o,
                value: u
              };
              for (const g of i.issues)
                g.path ? g.path.unshift(E) : g.path = [E], (c = r.issues) == null || c.push(g);
              if (r.issues || (r.issues = i.issues), s.abortEarly) {
                r.typed = !1;
                break;
              }
            }
            i.typed || (r.typed = !1), r.value[o] = i.value;
          } else if (l.fallback !== void 0) r.value[o] = /* @__PURE__ */ bt(l);
          else if (l.type !== "exact_optional" && l.type !== "optional" && l.type !== "nullish" && (x(this, "key", r, s, {
            input: void 0,
            expected: `"${o}"`,
            path: [{
              type: "object",
              origin: "key",
              input: n,
              key: o,
              value: n[o]
            }]
          }), s.abortEarly))
            break;
        }
      } else x(this, "type", r, s);
      return r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Ce(e, t) {
  return B({
    kind: "schema",
    type: "optional",
    reference: Ce,
    expects: `(${e.expects} | undefined)`,
    async: !1,
    wrapped: e,
    default: t,
    "~run"(r, s) {
      return r.value === void 0 && (this.default !== void 0 && (r.value = /* @__PURE__ */ Le(this, r, s)), r.value === void 0) ? (r.typed = !0, r) : this.wrapped["~run"](r, s);
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Lt(e, t) {
  return B({
    kind: "schema",
    type: "picklist",
    reference: Lt,
    expects: /* @__PURE__ */ yr(e.map(we), "|"),
    async: !1,
    options: e,
    message: t,
    "~run"(r, s) {
      return this.options.includes(r.value) ? r.typed = !0 : x(this, "type", r, s), r;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Z(e) {
  return B({
    kind: "schema",
    type: "string",
    reference: Z,
    expects: "string",
    async: !1,
    message: e,
    "~run"(t, r) {
      return typeof t.value == "string" ? t.typed = !0 : x(this, "type", t, r), t;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Ct() {
  return B({
    kind: "schema",
    type: "unknown",
    reference: Ct,
    expects: "unknown",
    async: !1,
    "~run"(e) {
      return e.typed = !0, e;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function Mt(e, t, r) {
  const s = e["~run"]({ value: t }, /* @__PURE__ */ yt());
  return {
    typed: s.typed,
    success: !s.issues,
    output: s.value,
    issues: s.issues
  };
}
var Dt = class extends Error {
  constructor(e) {
    super(`An error occurred in the native bridge: ${e}`), this.name = "NativeMethodError";
  }
};
const br = (e, t = Error) => {
  const r = typeof e == "string" ? JSON.parse(e) : e;
  if (r != null && r.__isError) {
    const s = new t(r.message);
    return s.name = r.name, s.stack = r.stack, s;
  }
  return e;
}, Vt = (e, t, ...r) => {
  if (t)
    try {
      t(...r);
    } catch (s) {
      console.error(`[WebViewBridge] \`${e}\` threw:`, s);
    }
}, $r = () => ({
  events: {},
  emit(e, ...t) {
    const r = this.events[e] || [];
    for (let s = 0, n = r.length; s < n; s++) r[s](...t);
  },
  on(e, t) {
    if (!this.events[e]) this.events[e] = [t];
    else {
      var r;
      (r = this.events[e]) === null || r === void 0 || r.push(t);
    }
    return () => {
      var s;
      const n = (s = this.events[e]) === null || s === void 0 ? void 0 : s.filter((c) => t !== c);
      n && n.length > 0 ? this.events[e] = n : delete this.events[e];
    };
  }
}), Tr = ({ emitter: e, evaluate: t, eventId: r, failHandler: s = !1, methodName: n, onFallback: c }) => new Promise((o, l) => {
  const a = e.on(`${n}-${r}`, (u, i) => {
    a(), i ? s instanceof Dt ? (Vt("onFallback", c), l(br(i))) : s instanceof Error ? l(s) : o(void 0) : o(u);
  });
  t();
}), wr = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", Lr = 21, jt = (e = Lr) => Array.from({ length: e }, () => wr[Math.floor(Math.random() * 62)]).join(""), Pe = (e, t) => {
  if (e === t) return !0;
  if (e && t && typeof e == "object" && typeof t == "object") {
    const r = Array.isArray(e), s = Array.isArray(t);
    let n, c, o;
    if (r && s) {
      if (c = e.length, c !== t.length) return !1;
      for (n = c; n-- !== 0; ) if (!Pe(e[n], t[n])) return !1;
      return !0;
    }
    if (r !== s) return !1;
    const l = Object.keys(e);
    if (c = l.length, c !== Object.keys(t).length) return !1;
    for (n = c; n-- !== 0; ) if (!Object.prototype.hasOwnProperty.call(t, l[n])) return !1;
    for (n = c; n-- !== 0; )
      if (o = l[n], !Pe(e[o], t[o])) return !1;
    return !0;
  }
  return e !== e && t !== t;
}, Cr = (e) => {
  for (const t of Object.keys(e)) e[t] === void 0 && delete e[t];
  return e;
}, Mr = (e, t) => `${e}-${t}:ack`;
var Fe = class extends Error {
  constructor(e) {
    super(`Method ${e} is not defined`), this.name = "MethodNotFoundError";
  }
};
const Dr = () => new Proxy({}, { get: () => () => Promise.resolve() });
function Q(e) {
  "@babel/helpers - typeof";
  return Q = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(t) {
    return typeof t;
  } : function(t) {
    return t && typeof Symbol == "function" && t.constructor === Symbol && t !== Symbol.prototype ? "symbol" : typeof t;
  }, Q(e);
}
function Vr(e, t) {
  if (Q(e) != "object" || !e) return e;
  var r;
  if (typeof Symbol != "undefined" && (r = e[Symbol.toPrimitive]) !== void 0) {
    var s = r.call(e, t);
    if (Q(s) != "object") return s;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return (t === "string" ? String : Number)(e);
}
function jr(e) {
  var t = Vr(e, "string");
  return Q(t) == "symbol" ? t : t + "";
}
function k(e, t, r) {
  return (t = jr(t)) in e ? Object.defineProperty(e, t, {
    value: r,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[t] = r, e;
}
function Ue(e, t) {
  var r = Object.keys(e);
  if (Object.getOwnPropertySymbols) {
    var s = Object.getOwnPropertySymbols(e);
    t && (s = s.filter(function(n) {
      return Object.getOwnPropertyDescriptor(e, n).enumerable;
    })), r.push.apply(r, s);
  }
  return r;
}
function j(e) {
  for (var t = 1; t < arguments.length; t++) {
    var r = arguments[t] != null ? arguments[t] : {};
    t % 2 ? Ue(Object(r), !0).forEach(function(s) {
      k(e, s, r[s]);
    }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : Ue(Object(r)).forEach(function(s) {
      Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s));
    });
  }
  return e;
}
const Gr = (e, t = {}) => {
  const r = () => n, s = (u) => {
    const i = j(j({}, n), Cr(u));
    if (Pe(n, i)) return;
    const E = n;
    n = i, o(n, E);
  };
  e.on("bridgeStateChange", (u) => {
    s(u);
  });
  let n = j({}, t);
  const c = /* @__PURE__ */ new Set(), o = (u, i) => {
    for (const E of c) E(u, i);
  };
  return {
    store: {
      getState: r,
      subscribe: (u) => (c.add(u), () => c.delete(u))
    },
    merge: (u) => {
      const i = n;
      n = j(j({}, n), u), o(n, i);
    }
  };
}, Gt = (e = {}) => {
  const t = e;
  return {
    getState: () => t,
    subscribe: () => () => {
    }
  };
};
var Fr = class {
  constructor(e, t, r, s, n) {
    this._bridgeId = e, this._options = t, this._emitter = r, this._bridgeMethods = s, this._nativeInitialState = n, k(this, "_defaultTimeoutMs", 2e3), k(this, "_isListenerRegistered", !1), k(this, "store", Gt()), k(this, "_mergeIntoStore", void 0), k(this, "_nativeBridgeMethodCount", 0), k(this, "loose", Dr()), this._hydrate(s, n);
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
  _createNativeMethod(e, t, r, s) {
    return (...n) => {
      const c = jt();
      return new Promise((o, l) => {
        let a = !1, u;
        const i = this._emitter.on(Mr(e, c), () => {
          i(), clearTimeout(u);
        }), E = () => {
          a = !0, i(), clearTimeout(u);
        };
        r > 0 && (u = setTimeout(() => {
          a || (E(), t ? l(/* @__PURE__ */ new Error("Timeout")) : o(void 0));
        }, r)), Tr({
          emitter: this._emitter,
          methodName: e,
          eventId: c,
          evaluate: () => {
            this._postMessage("bridge", {
              method: e,
              eventId: c,
              args: n
            });
          },
          onFallback: () => {
            s == null || s(e, n);
          },
          failHandler: t && new Dt(e)
        }).then((g) => {
          a || (E(), o(g));
        }, (g) => {
          a || (E(), l(g));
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
    return new Proxy(e, { get: (s, n) => n in s && !["isWebViewBridgeAvailable", "isNativeMethodAvailable"].includes(n) ? s[n] : this._createNativeMethod(n, this._willMethodThrowOnError(n), t, r) });
  }
  _hydrate(e, t = {}) {
    const { timeout: r = this._defaultTimeoutMs, onFallback: s, initialBridge: n = {} } = this._options, c = Object.entries(n).filter(([u, i]) => typeof i == "function"), o = c.map(([u]) => u);
    Object.defineProperties(this, Object.fromEntries(c.map(([u, i]) => [u, {
      value: i,
      writable: !0
    }]))), this._bridgeMethods = [...e, ...o], this._nativeBridgeMethodCount = e.length, this._nativeInitialState = t;
    const l = e.reduce((u, i) => {
      if (!this.isReactNativeWebView) return u;
      const E = this._createNativeMethod(i, this._willMethodThrowOnError(i), r, s);
      return Object.defineProperty(this, i, {
        value: E,
        writable: !1
      }), Object.assign(u, { [i]: E });
    }, j({}, n));
    this.loose = this._createLoose(l);
    const a = j(j({}, l), t);
    if (this._mergeIntoStore) this._mergeIntoStore(a);
    else {
      const { store: u, merge: i } = Gr(this._emitter, a);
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
    for (const [r, ...s] of t) this._emitter.emit(r, ...s);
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
const Ur = (e) => e === !0, kr = (e = {
  timeout: 2e3,
  throwOnError: !1,
  debug: !1
}) => {
  var t, r;
  if (typeof window == "undefined") {
    var s;
    const p = (s = e == null ? void 0 : e.initialBridge) !== null && s !== void 0 ? s : {}, P = Object.entries(p).filter(([A, b]) => typeof b == "function").map(([A]) => A);
    return {
      addEventListener: (A, b) => () => {
      },
      loose: {},
      isWebViewBridgeAvailable: P.length > 0,
      isNativeMethodAvailable: (A) => P.includes(A),
      store: Gt(e == null ? void 0 : e.initialBridge)
    };
  }
  e.debug && !window.ReactNativeWebView && console.warn("[WebViewBridge] Not in a WebView environment");
  const n = jt(), c = $r();
  window.nativeEmitterMap = j(j({}, window.nativeEmitterMap || {}), {}, { [n]: c }), window.nativeEmitter || (window.nativeEmitter = c);
  const o = (t = window.__bridgeMethods__) !== null && t !== void 0 ? t : [], l = new Fr(n, e, c, o, (r = window.__bridgeInitialState__) !== null && r !== void 0 ? r : {});
  if (o.length === 0) {
    const p = c.on("hydrate", ({ bridgeMethods: P, nativeInitialState: A, initialState: b }) => {
      p(), l._hydrate(P, A != null ? A : b);
    });
  }
  l._flushBatchedEvents(), !l._hasNativeBridgeMethods && l.isReactNativeWebView && l._requestHydrate();
  const { onFallback: a, onReady: u, initialBridge: i } = e, E = (p) => typeof (i == null ? void 0 : i[p]) == "function", g = (p) => {
    if (l._hasNativeBridgeMethods || !l.isReactNativeWebView) return;
    const P = l._nativeMethod(p);
    return (...A) => P(...A).catch((b) => {
      throw Ur(b) ? new Fe(p) : b;
    });
  }, D = (p) => (l._postMessage("fallback", { method: p }), l._willMethodThrowOnError(p) ? (...P) => (Vt("onFallback", a, p, P), Promise.reject(new Fe(p))) : (e.debug && console.warn(`[WebViewBridge] ${p} is not defined, using fallback.`), () => Promise.resolve())), G = new Proxy(l, { get: (p, P) => {
    var A;
    if (P in p) {
      if (typeof P == "string" && E(P)) {
        var b;
        return (b = g(P)) !== null && b !== void 0 ? b : Reflect.get(p, P);
      }
      return Reflect.get(p, P);
    }
    if (!(typeof P != "string" || P === "then"))
      return (A = g(P)) !== null && A !== void 0 ? A : D(P);
  } });
  return u == null || u(G), G;
};
var Ae = { exports: {} };
const Ft = 256, xr = Number.MAX_SAFE_INTEGER || /* istanbul ignore next */
9007199254740991, Br = 16, Xr = Ft - 6, Wr = [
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
var de = {
  MAX_LENGTH: Ft,
  MAX_SAFE_COMPONENT_LENGTH: Br,
  MAX_SAFE_BUILD_LENGTH: Xr,
  MAX_SAFE_INTEGER: xr,
  WHITESPACE_CHARACTERS: Wr,
  FLAG_INCLUDE_PRERELEASE: 1,
  FLAG_LOOSE: 2
};
const qr = typeof process == "object" && process.env && process.env.NODE_DEBUG && /\bsemver\b/i.test(process.env.NODE_DEBUG) ? (...e) => console.error("SEMVER", ...e) : () => {
};
var pe = qr;
(function(e, t) {
  const {
    MAX_SAFE_COMPONENT_LENGTH: r,
    MAX_SAFE_BUILD_LENGTH: s,
    MAX_LENGTH: n
  } = de, c = pe;
  t = e.exports = {};
  const o = t.re = [], l = t.safeRe = [], a = t.src = [], u = t.safeSrc = [], i = t.t = {};
  let E = 0;
  const g = "[a-zA-Z0-9-]", D = [
    ["\\s", 1],
    ["\\d", n],
    [g, s]
  ], G = (P) => {
    for (const [A, b] of D)
      P = P.split(`${A}*`).join(`${A}{0,${b}}`).split(`${A}+`).join(`${A}{1,${b}}`);
    return P;
  }, p = (P, A, b) => {
    const H = G(A), U = E++;
    c(P, U, A), i[P] = U, a[U] = A, u[U] = H, o[U] = new RegExp(A, b ? "g" : void 0), l[U] = new RegExp(H, b ? "g" : void 0);
  };
  p("NUMERICIDENTIFIER", "0|[1-9]\\d*"), p("NUMERICIDENTIFIERLOOSE", "\\d+"), p("NONNUMERICIDENTIFIER", `\\d*[a-zA-Z-]${g}*`), p("MAINVERSION", `(${a[i.NUMERICIDENTIFIER]})\\.(${a[i.NUMERICIDENTIFIER]})\\.(${a[i.NUMERICIDENTIFIER]})`), p("MAINVERSIONLOOSE", `(${a[i.NUMERICIDENTIFIERLOOSE]})\\.(${a[i.NUMERICIDENTIFIERLOOSE]})\\.(${a[i.NUMERICIDENTIFIERLOOSE]})`), p("PRERELEASEIDENTIFIER", `(?:${a[i.NONNUMERICIDENTIFIER]}|${a[i.NUMERICIDENTIFIER]})`), p("PRERELEASEIDENTIFIERLOOSE", `(?:${a[i.NONNUMERICIDENTIFIER]}|${a[i.NUMERICIDENTIFIERLOOSE]})`), p("PRERELEASE", `(?:-(${a[i.PRERELEASEIDENTIFIER]}(?:\\.${a[i.PRERELEASEIDENTIFIER]})*))`), p("PRERELEASELOOSE", `(?:-?(${a[i.PRERELEASEIDENTIFIERLOOSE]}(?:\\.${a[i.PRERELEASEIDENTIFIERLOOSE]})*))`), p("BUILDIDENTIFIER", `${g}+`), p("BUILD", `(?:\\+(${a[i.BUILDIDENTIFIER]}(?:\\.${a[i.BUILDIDENTIFIER]})*))`), p("FULLPLAIN", `v?${a[i.MAINVERSION]}${a[i.PRERELEASE]}?${a[i.BUILD]}?`), p("FULL", `^${a[i.FULLPLAIN]}$`), p("LOOSEPLAIN", `[v=\\s]*${a[i.MAINVERSIONLOOSE]}${a[i.PRERELEASELOOSE]}?${a[i.BUILD]}?`), p("LOOSE", `^${a[i.LOOSEPLAIN]}$`), p("GTLT", "((?:<|>)?=?)"), p("XRANGEIDENTIFIERLOOSE", `${a[i.NUMERICIDENTIFIERLOOSE]}|x|X|\\*`), p("XRANGEIDENTIFIER", `${a[i.NUMERICIDENTIFIER]}|x|X|\\*`), p("XRANGEPLAIN", `[v=\\s]*(${a[i.XRANGEIDENTIFIER]})(?:\\.(${a[i.XRANGEIDENTIFIER]})(?:\\.(${a[i.XRANGEIDENTIFIER]})(?:${a[i.PRERELEASE]})?${a[i.BUILD]}?)?)?`), p("XRANGEPLAINLOOSE", `[v=\\s]*(${a[i.XRANGEIDENTIFIERLOOSE]})(?:\\.(${a[i.XRANGEIDENTIFIERLOOSE]})(?:\\.(${a[i.XRANGEIDENTIFIERLOOSE]})(?:${a[i.PRERELEASELOOSE]})?${a[i.BUILD]}?)?)?`), p("XRANGE", `^${a[i.GTLT]}\\s*${a[i.XRANGEPLAIN]}$`), p("XRANGELOOSE", `^${a[i.GTLT]}\\s*${a[i.XRANGEPLAINLOOSE]}$`), p("COERCEPLAIN", `(^|[^\\d])(\\d{1,${r}})(?:\\.(\\d{1,${r}}))?(?:\\.(\\d{1,${r}}))?`), p("COERCE", `${a[i.COERCEPLAIN]}(?:$|[^\\d])`), p("COERCEFULL", a[i.COERCEPLAIN] + `(?:${a[i.PRERELEASE]})?(?:${a[i.BUILD]})?(?:$|[^\\d])`), p("COERCERTL", a[i.COERCE], !0), p("COERCERTLFULL", a[i.COERCEFULL], !0), p("LONETILDE", "(?:~>?)"), p("TILDETRIM", `(\\s*)${a[i.LONETILDE]}\\s+`, !0), t.tildeTrimReplace = "$1~", p("TILDE", `^${a[i.LONETILDE]}${a[i.XRANGEPLAIN]}$`), p("TILDELOOSE", `^${a[i.LONETILDE]}${a[i.XRANGEPLAINLOOSE]}$`), p("LONECARET", "(?:\\^)"), p("CARETTRIM", `(\\s*)${a[i.LONECARET]}\\s+`, !0), t.caretTrimReplace = "$1^", p("CARET", `^${a[i.LONECARET]}${a[i.XRANGEPLAIN]}$`), p("CARETLOOSE", `^${a[i.LONECARET]}${a[i.XRANGEPLAINLOOSE]}$`), p("COMPARATORLOOSE", `^${a[i.GTLT]}\\s*(${a[i.LOOSEPLAIN]})$|^$`), p("COMPARATOR", `^${a[i.GTLT]}\\s*(${a[i.FULLPLAIN]})$|^$`), p("COMPARATORTRIM", `(\\s*)${a[i.GTLT]}\\s*(${a[i.LOOSEPLAIN]}|${a[i.XRANGEPLAIN]})`, !0), t.comparatorTrimReplace = "$1$2$3", p("HYPHENRANGE", `^\\s*(${a[i.XRANGEPLAIN]})\\s+-\\s+(${a[i.XRANGEPLAIN]})\\s*$`), p("HYPHENRANGELOOSE", `^\\s*(${a[i.XRANGEPLAINLOOSE]})\\s+-\\s+(${a[i.XRANGEPLAINLOOSE]})\\s*$`), p("STAR", "(<|>)?=?\\s*\\*"), p("GTE0", "^\\s*>=\\s*0\\.0\\.0\\s*$"), p("GTE0PRE", "^\\s*>=\\s*0\\.0\\.0-0\\s*$");
})(Ae, Ae.exports);
var te = Ae.exports;
const Hr = Object.freeze({ loose: !0 }), zr = Object.freeze({}), Kr = (e) => e ? typeof e != "object" ? Hr : e : zr;
var Me = Kr;
const ke = /^[0-9]+$/, Yr = (e, t) => {
  if (typeof e == "number" && typeof t == "number")
    return e === t ? 0 : e < t ? -1 : 1;
  const r = ke.test(e), s = ke.test(t);
  return r && s && (e = +e, t = +t), e === t ? 0 : r && !s ? -1 : s && !r ? 1 : e < t ? -1 : 1;
};
var Zr = {
  compareIdentifiers: Yr
};
const se = pe, { MAX_LENGTH: xe, MAX_SAFE_INTEGER: ne } = de, { safeRe: ie, t: oe } = te, Jr = Me, { compareIdentifiers: ve } = Zr, Qr = (e, t) => {
  const r = t.split(".");
  if (r.length > e.length)
    return !1;
  for (let s = 0; s < r.length; s++)
    if (ve(e[s], r[s]) !== 0)
      return !1;
  return !0;
};
let es = class V {
  constructor(t, r) {
    if (r = Jr(r), t instanceof V) {
      if (t.loose === !!r.loose && t.includePrerelease === !!r.includePrerelease)
        return t;
      t = t.version;
    } else if (typeof t != "string")
      throw new TypeError(`Invalid version. Must be a string. Got type "${typeof t}".`);
    if (t.length > xe)
      throw new TypeError(
        `version is longer than ${xe} characters`
      );
    se("SemVer", t, r), this.options = r, this.loose = !!r.loose, this.includePrerelease = !!r.includePrerelease;
    const s = t.trim().match(r.loose ? ie[oe.LOOSE] : ie[oe.FULL]);
    if (!s)
      throw new TypeError(`Invalid Version: ${t}`);
    if (this.raw = t, this.major = +s[1], this.minor = +s[2], this.patch = +s[3], this.major > ne || this.major < 0)
      throw new TypeError("Invalid major version");
    if (this.minor > ne || this.minor < 0)
      throw new TypeError("Invalid minor version");
    if (this.patch > ne || this.patch < 0)
      throw new TypeError("Invalid patch version");
    s[4] ? this.prerelease = s[4].split(".").map((n) => {
      if (/^[0-9]+$/.test(n)) {
        const c = +n;
        if (c >= 0 && c < ne)
          return c;
      }
      return n;
    }) : this.prerelease = [], this.build = s[5] ? s[5].split(".") : [], this.format();
  }
  format() {
    return this.version = `${this.major}.${this.minor}.${this.patch}`, this.prerelease.length && (this.version += `-${this.prerelease.join(".")}`), this.version;
  }
  toString() {
    return this.version;
  }
  compare(t) {
    if (se("SemVer.compare", this.version, this.options, t), !(t instanceof V)) {
      if (typeof t == "string" && t === this.version)
        return 0;
      t = new V(t, this.options);
    }
    return t.version === this.version ? 0 : this.compareMain(t) || this.comparePre(t);
  }
  compareMain(t) {
    return t instanceof V || (t = new V(t, this.options)), this.major < t.major ? -1 : this.major > t.major ? 1 : this.minor < t.minor ? -1 : this.minor > t.minor ? 1 : this.patch < t.patch ? -1 : this.patch > t.patch ? 1 : 0;
  }
  comparePre(t) {
    if (t instanceof V || (t = new V(t, this.options)), this.prerelease.length && !t.prerelease.length)
      return -1;
    if (!this.prerelease.length && t.prerelease.length)
      return 1;
    if (!this.prerelease.length && !t.prerelease.length)
      return 0;
    let r = 0;
    do {
      const s = this.prerelease[r], n = t.prerelease[r];
      if (se("prerelease compare", r, s, n), s === void 0 && n === void 0)
        return 0;
      if (n === void 0)
        return 1;
      if (s === void 0)
        return -1;
      if (s === n)
        continue;
      return ve(s, n);
    } while (++r);
  }
  compareBuild(t) {
    t instanceof V || (t = new V(t, this.options));
    let r = 0;
    do {
      const s = this.build[r], n = t.build[r];
      if (se("build compare", r, s, n), s === void 0 && n === void 0)
        return 0;
      if (n === void 0)
        return 1;
      if (s === void 0)
        return -1;
      if (s === n)
        continue;
      return ve(s, n);
    } while (++r);
  }
  // preminor will bump the version up to the next minor release, and immediately
  // down to pre-release. premajor and prepatch work the same way.
  inc(t, r, s) {
    if (t.startsWith("pre")) {
      if (!r && s === !1)
        throw new Error("invalid increment argument: identifier is empty");
      if (r) {
        const n = `-${r}`.match(this.options.loose ? ie[oe.PRERELEASELOOSE] : ie[oe.PRERELEASE]);
        if (!n || n[1] !== r)
          throw new Error(`invalid identifier: ${r}`);
      }
    }
    switch (t) {
      case "premajor":
        this.prerelease.length = 0, this.patch = 0, this.minor = 0, this.major++, this.inc("pre", r, s);
        break;
      case "preminor":
        this.prerelease.length = 0, this.patch = 0, this.minor++, this.inc("pre", r, s);
        break;
      case "prepatch":
        this.prerelease.length = 0, this.inc("patch", r, s), this.inc("pre", r, s);
        break;
      case "prerelease":
        this.prerelease.length === 0 && this.inc("patch", r, s), this.inc("pre", r, s);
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
        const n = Number(s) ? 1 : 0;
        if (this.prerelease.length === 0)
          this.prerelease = [n];
        else {
          let c = this.prerelease.length;
          for (; --c >= 0; )
            typeof this.prerelease[c] == "number" && (this.prerelease[c]++, c = -2);
          if (c === -1) {
            if (r === this.prerelease.join(".") && s === !1)
              throw new Error("invalid increment argument: identifier already exists");
            this.prerelease.push(n);
          }
        }
        if (r) {
          let c = [r, n];
          if (s === !1 && (c = [r]), Qr(this.prerelease, r)) {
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
var re = es;
const Be = re, ts = (e, t, r = !1) => {
  if (e instanceof Be)
    return e;
  try {
    return new Be(e, t);
  } catch (s) {
    if (!r)
      return null;
    throw s;
  }
};
var rs = ts;
const Xe = re, ss = (e, t, r) => new Xe(e, r).compare(new Xe(t, r));
var X = ss;
const ns = X, is = (e, t, r) => ns(e, t, r) > 0;
var os = is;
const as = X, cs = (e, t, r) => as(e, t, r) < 0;
var us = cs;
const ls = X, ds = (e, t, r) => ls(e, t, r) === 0;
var ps = ds;
const fs = X, Es = (e, t, r) => fs(e, t, r) !== 0;
var hs = Es;
const Ss = X, Is = (e, t, r) => Ss(e, t, r) >= 0;
var Ut = Is;
const Os = X, Rs = (e, t, r) => Os(e, t, r) <= 0;
var _s = Rs;
const gs = ps, Ns = hs, ms = os, Ps = Ut, As = us, vs = _s, ys = (e, t, r, s) => {
  switch (t) {
    case "===":
      return typeof e == "object" && (e = e.version), typeof r == "object" && (r = r.version), e === r;
    case "!==":
      return typeof e == "object" && (e = e.version), typeof r == "object" && (r = r.version), e !== r;
    case "":
    case "=":
    case "==":
      return gs(e, r, s);
    case "!=":
      return Ns(e, r, s);
    case ">":
      return ms(e, r, s);
    case ">=":
      return Ps(e, r, s);
    case "<":
      return As(e, r, s);
    case "<=":
      return vs(e, r, s);
    default:
      throw new TypeError(`Invalid operator: ${t}`);
  }
};
var bs = ys;
const $s = re, Ts = rs, { safeRe: ae, t: ce } = te, ws = (e, t) => {
  if (e instanceof $s)
    return e;
  if (typeof e == "number" && (e = String(e)), typeof e != "string")
    return null;
  t = t || {};
  let r = null;
  if (!t.rtl)
    r = e.match(t.includePrerelease ? ae[ce.COERCEFULL] : ae[ce.COERCE]);
  else {
    const a = t.includePrerelease ? ae[ce.COERCERTLFULL] : ae[ce.COERCERTL];
    let u;
    for (; (u = a.exec(e)) && (!r || r.index + r[0].length !== e.length); )
      (!r || u.index + u[0].length !== r.index + r[0].length) && (r = u), a.lastIndex = u.index + u[1].length + u[2].length;
    a.lastIndex = -1;
  }
  if (r === null)
    return null;
  const s = r[2], n = r[3] || "0", c = r[4] || "0", o = t.includePrerelease && r[5] ? `-${r[5]}` : "", l = t.includePrerelease && r[6] ? `+${r[6]}` : "";
  return Ts(`${s}.${n}.${c}${o}${l}`, t);
};
var Ls = ws;
class Cs {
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
        const n = this.map.keys().next().value;
        this.delete(n);
      }
      this.map.set(t, r);
    }
    return this;
  }
}
var Ms = Cs;
const {
  MAX_LENGTH: ye,
  MAX_SAFE_BUILD_LENGTH: kt,
  WHITESPACE_CHARACTERS: Ds
} = de, xt = new Uint8Array(65536);
for (const e of Ds)
  xt[e.charCodeAt(0)] = 1;
const be = (e) => e !== void 0 && xt[e.charCodeAt(0)] === 1, We = (e) => e === "v" || e === "=" || be(e), ee = (e) => e !== void 0 && e >= "0" && e <= "9", Bt = (e) => e !== void 0 && (e >= "a" && e <= "z" || e >= "A" && e <= "Z"), Xt = (e) => ee(e) || Bt(e) || e === "-", $e = (e) => ee(e) || e === "x" || e === "X" || e === "*", Wt = (e, t, r, s) => {
  if (!ee(e[t]))
    return t;
  if (t >= s.start && t < s.end)
    return Math.min(t + r, s.end);
  if (t >= s.previousStart && t < s.previousEnd)
    return Math.min(t + r, s.previousEnd);
  let n = t + 1;
  for (; ee(e[n]); )
    n++;
  return s.previousStart = s.start, s.previousEnd = s.end, s.start = t, s.end = n, Math.min(t + r, n);
}, De = (e, t, r, s) => !r && e[t] === "0" ? t + 1 : Wt(e, t, r ? ye : ye + 1, s), Oe = (e, t, r, s) => {
  const n = Wt(e, t, ye, s);
  if (Bt(e[n]) || e[n] === "-") {
    let c = n + 1;
    const o = c + kt;
    for (; c < o && Xt(e[c]); )
      c++;
    return c;
  }
  return De(e, t, r, s);
}, qt = (e, t, r, s) => {
  const n = e[t] === "-";
  if (!r && !n)
    return t;
  const c = t + (n ? 1 : 0);
  let o = Oe(e, c, r, s);
  if (o === c) {
    if (!r || !n)
      return t;
    o = Oe(e, t, r, s);
  }
  for (; e[o] === "."; ) {
    const l = Oe(e, o + 1, r, s);
    if (l === o + 1)
      break;
    o = l;
  }
  return o;
}, qe = (e, t) => {
  let r = t;
  for (; r - t < kt && Xt(e[r]); )
    r++;
  return r;
}, Ht = (e, t) => {
  if (e[t] !== "+")
    return t;
  let r = qe(e, t + 1);
  if (r === t + 1)
    return t;
  for (; e[r] === "."; ) {
    const s = qe(e, r + 1);
    if (s === r + 1)
      break;
    r = s;
  }
  return r;
}, Vs = (e, t, r) => {
  let s = t;
  for (let c = 0; c < 3; c++) {
    const o = De(e, s, !0, r);
    if (o === s)
      return t;
    if (s = o, c < 2) {
      if (e[s] !== ".")
        return t;
      s++;
    }
  }
  const n = qt(e, s, !0, r);
  return Ht(e, n);
}, He = (e, t, r) => ee(e[t]) ? De(e, t, !1, r) : $e(e[t]) ? t + 1 : t, js = (e, t, r) => {
  let s = He(e, t, r);
  for (let c = 0; c < 2; c++) {
    if (e[s] !== ".")
      return s;
    const o = He(e, s + 1, r);
    if (o === s + 1)
      return s;
    s = o;
  }
  const n = qt(e, s, !1, r);
  return Ht(e, n);
}, Gs = (e, t, r) => {
  const s = Vs(e, t, r);
  return s !== t ? s : js(e, t, r);
}, Fs = (e, t) => {
  let r = t;
  return be(e[r]) && r++, (e[r] === "<" || e[r] === ">") && r++, e[r] === "=" && r++, be(e[r]) ? r : -1;
}, Us = (e) => {
  let t = "", r = 0, s = 0;
  const n = { start: -1, end: -1, previousStart: -1, previousEnd: -1 };
  for (; s < e.length; ) {
    const c = s;
    if (e[s] === "<" || e[s] === ">")
      s++;
    else if (!We(e[s]) && !$e(e[s])) {
      s++;
      continue;
    }
    for (; s < e.length && We(e[s]); )
      s++;
    if (!$e(e[s]))
      continue;
    const o = Fs(e, c);
    o !== -1 && (t += e.slice(r, o), r = o + 1), s = Gs(e, s, n);
  }
  return t + e.slice(r);
};
var ks = Us, Re, ze;
function M() {
  if (ze) return Re;
  ze = 1;
  const e = /\s+/g;
  class t {
    constructor(d, I) {
      if (I = n(I), d instanceof t)
        return d.loose === !!I.loose && d.includePrerelease === !!I.includePrerelease ? d : new t(d.raw, I);
      if (d instanceof c)
        return this.raw = d.value, this.set = [[d]], this.formatted = void 0, this;
      if (this.options = I, this.loose = !!I.loose, this.includePrerelease = !!I.includePrerelease, this.raw = d.trim().replace(e, " "), this.set = this.raw.split("||").map((S) => this.parseRange(S.trim())).filter((S) => S.length), !this.set.length)
        throw new TypeError(`Invalid SemVer Range: ${this.raw}`);
      if (this.set.length > 1) {
        const S = this.set[0];
        if (this.set = this.set.filter((_) => !A(_[0])), this.set.length === 0)
          this.set = [S];
        else if (this.set.length > 1) {
          for (const _ of this.set)
            if (_.length === 1 && b(_[0])) {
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
          const I = this.set[d];
          for (let S = 0; S < I.length; S++)
            S > 0 && (this.formatted += " "), this.formatted += I[S].toString().trim();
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
      d = d.replace(P, "");
      const S = ((this.options.includePrerelease && G) | (this.options.loose && p)) + ":" + d, _ = s.get(S);
      if (_)
        return _;
      const h = this.options.loose, R = h ? u[E.HYPHENRANGELOOSE] : u[E.HYPHENRANGE];
      d = d.replace(R, Rr(this.options.includePrerelease)), o("hyphen replace", d), d = a(d), o("comparator trim", d), d = d.replace(u[E.TILDETRIM], g), o("tilde trim", d), d = d.replace(u[E.CARETTRIM], D), o("caret trim", d);
      let y = d.split(" ").map((T) => U(T, this.options)).join(" ").split(/\s+/).map((T) => Or(T, this.options));
      h && (y = y.filter((T) => (o("loose invalid filter", T, this.options), !!T.match(u[E.COMPARATORLOOSE])))), o("range list", y);
      const N = /* @__PURE__ */ new Map(), v = y.map((T) => new c(T, this.options));
      for (const T of v) {
        if (A(T))
          return [T];
        N.set(T.value, T);
      }
      N.size > 1 && N.has("") && N.delete("");
      const C = [...N.values()];
      return s.set(S, C), C;
    }
    intersects(d, I) {
      if (!(d instanceof t))
        throw new TypeError("a Range is required");
      return this.set.some((S) => H(S, I) && d.set.some((_) => H(_, I) && S.every((h) => _.every((R) => h.intersects(R, I)))));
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
      for (let I = 0; I < this.set.length; I++)
        if (_r(this.set[I], d, this.options))
          return !0;
      return !1;
    }
  }
  Re = t;
  const r = Ms, s = new r(), n = Me, c = fe(), o = pe, l = re, a = ks, {
    safeRe: u,
    src: i,
    t: E,
    tildeTrimReplace: g,
    caretTrimReplace: D
  } = te, { FLAG_INCLUDE_PRERELEASE: G, FLAG_LOOSE: p } = de, P = new RegExp(i[E.BUILD], "g"), A = (f) => f.value === "<0.0.0-0", b = (f) => f.value === "", H = (f, d) => {
    let I = !0;
    const S = f.slice();
    let _ = S.pop();
    for (; I && S.length; )
      I = S.every((h) => _.intersects(h, d)), _ = S.pop();
    return I;
  }, U = (f, d) => (f = f.replace(u[E.BUILD], ""), o("comp", f, d), f = fr(f, d), o("caret", f), f = dr(f, d), o("tildes", f), f = hr(f, d), o("xrange", f), f = Ir(f, d), o("stars", f), f), L = (f) => !f || f.toLowerCase() === "x" || f === "*", lr = (f, d, I) => L(f) && !L(d) || L(d) && I && !L(I), dr = (f, d) => f.trim().split(/\s+/).map((I) => pr(I, d)).join(" "), pr = (f, d) => {
    const I = d.loose ? u[E.TILDELOOSE] : u[E.TILDE], S = d.includePrerelease ? "-0" : "";
    return f.replace(I, (_, h, R, y, N) => {
      o("tilde", f, _, h, R, y, N);
      let v;
      return L(h) ? v = "" : L(R) ? v = `>=${h}.0.0${S} <${+h + 1}.0.0-0` : L(y) ? v = `>=${h}.${R}.0${S} <${h}.${+R + 1}.0-0` : N ? (o("replaceTilde pr", N), v = `>=${h}.${R}.${y}-${N} <${h}.${+R + 1}.0-0`) : v = `>=${h}.${R}.${y} <${h}.${+R + 1}.0-0`, o("tilde return", v), v;
    });
  }, fr = (f, d) => f.trim().split(/\s+/).map((I) => Er(I, d)).join(" "), Er = (f, d) => {
    o("caret", f, d);
    const I = d.loose ? u[E.CARETLOOSE] : u[E.CARET], S = d.includePrerelease ? "-0" : "";
    return f.replace(I, (_, h, R, y, N) => {
      o("caret", f, _, h, R, y, N);
      let v;
      return L(h) ? v = "" : L(R) ? v = `>=${h}.0.0${S} <${+h + 1}.0.0-0` : L(y) ? h === "0" ? v = `>=${h}.${R}.0${S} <${h}.${+R + 1}.0-0` : v = `>=${h}.${R}.0${S} <${+h + 1}.0.0-0` : N ? (o("replaceCaret pr", N), h === "0" ? R === "0" ? v = `>=${h}.${R}.${y}-${N} <${h}.${R}.${+y + 1}-0` : v = `>=${h}.${R}.${y}-${N} <${h}.${+R + 1}.0-0` : v = `>=${h}.${R}.${y}-${N} <${+h + 1}.0.0-0`) : (o("no pr"), h === "0" ? R === "0" ? v = `>=${h}.${R}.${y} <${h}.${R}.${+y + 1}-0` : v = `>=${h}.${R}.${y} <${h}.${+R + 1}.0-0` : v = `>=${h}.${R}.${y} <${+h + 1}.0.0-0`), o("caret return", v), v;
    });
  }, hr = (f, d) => (o("replaceXRanges", f, d), f.split(/\s+/).map((I) => Sr(I, d)).join(" ")), Sr = (f, d) => {
    f = f.trim();
    const I = d.loose ? u[E.XRANGELOOSE] : u[E.XRANGE];
    return f.replace(I, (S, _, h, R, y, N) => {
      if (o("xRange", f, S, _, h, R, y, N), lr(h, R, y))
        return f;
      const v = L(h), C = v || L(R), T = C || L(y), z = T;
      return _ === "=" && z && (_ = ""), N = d.includePrerelease ? "-0" : "", v ? _ === ">" || _ === "<" ? S = "<0.0.0-0" : S = "*" : _ && z ? (C && (R = 0), y = 0, _ === ">" ? (_ = ">=", C ? (h = +h + 1, R = 0, y = 0) : (R = +R + 1, y = 0)) : _ === "<=" && (_ = "<", C ? h = +h + 1 : R = +R + 1), _ === "<" && (N = "-0"), S = `${_ + h}.${R}.${y}${N}`) : C ? S = `>=${h}.0.0${N} <${+h + 1}.0.0-0` : T && (S = `>=${h}.${R}.0${N} <${h}.${+R + 1}.0-0`), o("xRange return", S), S;
    });
  }, Ir = (f, d) => (o("replaceStars", f, d), f.trim().replace(u[E.STAR], "")), Or = (f, d) => (o("replaceGTE0", f, d), f.trim().replace(u[d.includePrerelease ? E.GTE0PRE : E.GTE0], "")), Rr = (f) => (d, I, S, _, h, R, y, N, v, C, T, z) => (L(S) ? I = "" : L(_) ? I = `>=${S}.0.0${f ? "-0" : ""}` : L(h) ? I = `>=${S}.${_}.0${f ? "-0" : ""}` : R ? I = `>=${I}` : I = `>=${I}${f ? "-0" : ""}`, L(v) ? N = "" : L(C) ? N = `<${+v + 1}.0.0-0` : L(T) ? N = `<${v}.${+C + 1}.0-0` : z ? N = `<=${v}.${C}.${T}-${z}` : f ? N = `<${v}.${C}.${+T + 1}-0` : N = `<=${N}`, `${I} ${N}`.trim()), _r = (f, d, I) => {
    for (let S = 0; S < f.length; S++)
      if (!f[S].test(d))
        return !1;
    if (d.prerelease.length && !I.includePrerelease) {
      for (let S = 0; S < f.length; S++)
        if (o(f[S].semver), f[S].semver !== c.ANY && f[S].semver.prerelease.length > 0) {
          const _ = f[S].semver;
          if (_.major === d.major && _.minor === d.minor && _.patch === d.patch)
            return !0;
        }
      return !1;
    }
    return !0;
  };
  return Re;
}
var _e, Ke;
function fe() {
  if (Ke) return _e;
  Ke = 1;
  const e = Symbol("SemVer ANY");
  class t {
    static get ANY() {
      return e;
    }
    constructor(i, E) {
      if (E = r(E), i instanceof t) {
        if (i.loose === !!E.loose)
          return i;
        i = i.value;
      }
      i = i.trim().split(/\s+/).join(" "), o("comparator", i, E), this.options = E, this.loose = !!E.loose, this.parse(i), this.semver === e ? this.value = "" : this.value = this.operator + this.semver.version, o("comp", this);
    }
    parse(i) {
      const E = this.options.loose ? s[n.COMPARATORLOOSE] : s[n.COMPARATOR], g = i.match(E);
      if (!g)
        throw new TypeError(`Invalid comparator: ${i}`);
      this.operator = g[1] !== void 0 ? g[1] : "", this.operator === "=" && (this.operator = ""), g[2] ? this.semver = new l(g[2], this.options.loose) : this.semver = e;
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
    intersects(i, E) {
      if (!(i instanceof t))
        throw new TypeError("a Comparator is required");
      return this.operator === "" ? this.value === "" ? !0 : new a(i.value, E).test(this.value) : i.operator === "" ? i.value === "" ? !0 : new a(this.value, E).test(i.semver) : (E = r(E), E.includePrerelease && (this.value === "<0.0.0-0" || i.value === "<0.0.0-0") || !E.includePrerelease && (this.value.startsWith("<0.0.0") || i.value.startsWith("<0.0.0")) ? !1 : !!(this.operator.startsWith(">") && i.operator.startsWith(">") || this.operator.startsWith("<") && i.operator.startsWith("<") || this.semver.version === i.semver.version && this.operator.includes("=") && i.operator.includes("=") || c(this.semver, "<", i.semver, E) && this.operator.startsWith(">") && i.operator.startsWith("<") || c(this.semver, ">", i.semver, E) && this.operator.startsWith("<") && i.operator.startsWith(">")));
    }
  }
  _e = t;
  const r = Me, { safeRe: s, t: n } = te, c = bs, o = pe, l = re, a = M();
  return _e;
}
M();
M();
M();
M();
M();
M();
const xs = fe(), { ANY: jn } = xs;
M();
M();
M();
const Ve = fe(), { ANY: Gn } = Ve;
new Ve(">=0.0.0-0");
new Ve(">=0.0.0");
const ge = te, Bs = Ut, Xs = Ls;
fe();
M();
var Ye = {
  gte: Bs,
  coerce: Xs,
  re: ge.re,
  src: ge.src,
  tokens: ge.t
};
function w(e) {
  return window.__appsInTossConstants[e];
}
const Ws = /* @__PURE__ */ Tt({
  __instanceof: /* @__PURE__ */ $t("Error"),
  name: /* @__PURE__ */ Z(),
  message: /* @__PURE__ */ Z(),
  stack: /* @__PURE__ */ Ce(/* @__PURE__ */ Z())
});
function zt(e) {
  const t = /* @__PURE__ */ Mt(Ws, e);
  if (!t.success) return e;
  const { __instanceof: r, name: s, message: n, stack: c, ...o } = t.output, l = new Error(n);
  return l.name = s, l.stack = c, Object.entries(o).forEach(([a, u]) => {
    l[a] = u;
  }), l;
}
function qs(e) {
  const t = zt(e);
  if (t !== e) throw t;
  return e;
}
function Hs() {
  return kr({
    timeout: 0,
    throwOnError: !0
  });
}
let ue = null;
function Kt() {
  return ue != null || (ue = Hs()), ue;
}
function Yt() {
  if (typeof window == "undefined" || window.ReactNativeWebView == null) throw new Error("apps-in-toss 웹뷰 환경이 아니에요. 토스 앱 안에서만 호출할 수 있어요.");
}
const zs = "appsInTossEvent", Ks = /* @__PURE__ */ wt({
  subscriptionId: /* @__PURE__ */ Z(),
  kind: /* @__PURE__ */ Lt(["event", "error"]),
  payload: /* @__PURE__ */ Ce(/* @__PURE__ */ Ct())
});
function Ys() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
const Ze = () => {
};
function F(e, t) {
  if (typeof window == "undefined") return Ze;
  Yt();
  const r = Kt(), s = Ys(), n = r.addEventListener(zs, (c) => {
    var a, u;
    const o = /* @__PURE__ */ Mt(Ks, c);
    if (!o.success || o.output.subscriptionId !== s) return;
    const l = o.output;
    l.kind === "event" ? (a = t.onEvent) == null || a.call(t, l.payload) : (u = t.onError) == null || u.call(t, zt(l.payload));
  });
  return r.loose.__subscribeAppEvent({
    method: e,
    subscriptionId: s,
    params: t.params
  }).catch((c) => {
    var o;
    (o = t.onError) == null || o.call(t, c);
  }), () => {
    n(), r.loose.__unsubscribeAppEvent({ subscriptionId: s }).catch(Ze);
  };
}
function O(e, ...t) {
  return Yt(), Kt().loose[e](...t).then(qs);
}
Object.assign((e) => O("getCachedStatusAppsInTossAdmob", e), { isSupported: () => w("isGetCachedStatusAppsInTossAdmobSupported") });
Object.assign((e) => {
  let t = !1;
  return O("loadAppsInTossAdmob", e.options).then((r) => {
    t || e.onEvent({
      type: "loaded",
      data: r
    });
  }).catch((r) => {
    t || e.onError(r);
  }), () => {
    t = !0;
  };
}, { isSupported: () => w("isLoadAppsInTossAdmobSupported") });
Object.assign((e) => F("showAppsInTossAdmob", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), { isSupported: () => w("isShowAppsInTossAdmobSupported") });
const Zs = "3.12.1";
function Ee() {
  var e;
  if (typeof window != "undefined")
    return (e = window.__appsInToss) == null ? void 0 : e.ads;
}
function je() {
  const e = Ee();
  if (e == null) throw new Error("[toss-ad] Failed to find injected sdk by host.");
  return e;
}
function Ge(e) {
  return e instanceof Error ? e : new Error(String(e));
}
function Js(e) {
  var t, r;
  try {
    je().initialize({
      ...e,
      sdkVersion: Zs
    });
  } catch (s) {
    (r = (t = e.callbacks) == null ? void 0 : t.onInitializationFailed) == null || r.call(t, Ge(s));
  }
}
function Qs(e, t, r = {}) {
  var s, n;
  try {
    je().attach(e, t, r);
  } catch (c) {
    (n = (s = r.callbacks) == null ? void 0 : s.onAdFailedToRender) == null || n.call(s, {
      slotId: "",
      adGroupId: e.trim(),
      adMetadata: {},
      error: {
        code: 0,
        message: Ge(c).message
      }
    });
  }
}
function en(e, t, r = {}) {
  var s, n;
  try {
    return je().attachBanner(e, t, r);
  } catch (c) {
    return (n = (s = r.callbacks) == null ? void 0 : s.onAdFailedToRender) == null || n.call(s, {
      slotId: "",
      adGroupId: e.trim(),
      adMetadata: {},
      error: {
        code: 0,
        message: Ge(c).message
      }
    }), { destroy() {
    } };
  }
}
function tn(e) {
  var t;
  (t = Ee()) == null || t.destroy(e);
}
function rn() {
  var e;
  (e = Ee()) == null || e.destroyAll();
}
function K() {
  var e, t;
  return (t = (e = Ee()) == null ? void 0 : e.initialize.isSupported()) != null ? t : !1;
}
Object.assign(Js, { isSupported: K }), Object.assign(Qs, { isSupported: K }), Object.assign(en, { isSupported: K }), Object.assign(tn, { isSupported: K }), Object.assign(rn, { isSupported: K });
const Je = Object.assign((e) => F("loadFullScreenAd", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), { isSupported: () => w("isLoadFullScreenAdSupported") }), Qe = Object.assign((e) => F("showFullScreenAd", {
  params: e.options,
  onEvent: e.onEvent,
  onError: e.onError
}), { isSupported: () => w("isShowFullScreenAdSupported") });
var W = class extends Error {
  constructor({ methodName: e, message: t }) {
    super(), this.name = `${e} permission error`, this.message = t;
  }
}, sn = class extends W {
  constructor() {
    super({
      methodName: "getClipboardText",
      message: "클립보드 읽기 권한이 거부되었어요."
    });
  }
};
function q(e, t, r) {
  return Object.assign(async (...n) => {
    if (await O("requestPermission", t) === "denied") throw new r();
    return e(...n);
  }, {
    getPermission: () => O("getPermission", t),
    openPermissionDialog: () => O("openPermissionDialog", t)
  });
}
q(() => O("getClipboardText"), {
  name: "clipboard",
  access: "read"
}, sn);
var nn = class extends W {
  constructor() {
    super({
      methodName: "setClipboardText",
      message: "클립보드 쓰기 권한이 거부되었어요."
    });
  }
};
q((e) => O("setClipboardText", { text: e }), {
  name: "clipboard",
  access: "write"
}, nn);
function $(e) {
  var s;
  if (w("operationalEnvironment") === "sandbox") return !0;
  const t = w("tossAppVersion"), r = w("platformOS") === "ios" ? e.ios : e.android;
  return r === void 0 ? !1 : r === "always" ? !0 : r === "never" ? !1 : Ye.gte((s = Ye.coerce(t)) != null ? s : t, r);
}
const et = "UNSUPPORTED_APP_VERSION", tt = "UNSUPPORTED_OS_VERSION";
function on({ android: e, ios: t }) {
  return e == null && t == null ? "현재 토스앱 버전에서 사용할 수 없는 기능이에요. 토스앱을 최신 버전으로 업데이트해 주세요." : e != null && t != null ? e === t ? `토스앱 ${e} 이상에서 사용할 수 있어요.` : `토스앱 Android ${e}, iOS ${t} 이상에서 사용할 수 있어요.` : `${e != null ? "Android" : "iOS"} 토스앱 ${e != null ? e : t} 이상에서만 사용할 수 있어요.`;
}
function rt(e) {
  const t = new Error(on(e));
  return t.name = et, t.code = et, t;
}
function an({ android: e, ios: t }) {
  return e == null && t == null ? "현재 기기의 OS 버전에서 사용할 수 없는 기능이에요. OS를 최신 버전으로 업데이트해 주세요." : e != null && t != null ? `Android ${e}, iOS ${t} 이상에서만 사용할 수 있어요. 기기의 OS를 업데이트해 주세요.` : `${e != null ? "Android" : "iOS"} ${e != null ? e : t} 이상에서만 사용할 수 있어요.`;
}
function st(e) {
  const t = new Error(an(e));
  return t.name = tt, t.code = tt, t;
}
function cn(e) {
  return $(e);
}
function un(e, t) {
  const { MIN_OS_VERSION: r, MIN_TOSS_APP_VERSION: s } = e;
  if (r == null) {
    if (!t()) throw rt(s != null ? s : {});
    return;
  }
  if (r[w("platformOS")] == null) throw st(r);
  if (s != null && !cn(s)) throw rt(s);
  if (!t()) throw st(r);
}
function m(e, t) {
  const r = t != null ? () => w(t) : () => {
    var s;
    return ((s = e.isSupported) == null ? void 0 : s.call(e)) !== !1;
  };
  return Object.assign((...s) => (un(e, r), e(...s)), e, { isSupported: r });
}
const ln = Object.assign((e) => O("fetchAlbumItems", e != null ? e : {}), { isSupported: () => w("isFetchAlbumItemsSupported") });
var dn = class extends W {
  constructor() {
    super({
      methodName: "fetchContacts",
      message: "연락처 권한이 거부되었어요."
    });
  }
};
q((e) => O("fetchContacts", e), {
  name: "contacts",
  access: "read"
}, dn);
const pn = Object.assign(() => O("getFoldableDisplayInfo"), {
  MIN_TOSS_APP_VERSION: {
    android: "5.283.0",
    ios: "5.282.0"
  },
  isSupported: () => w("isGetFoldableDisplayInfoSupported")
});
var Zt = class extends W {
  constructor() {
    super({
      methodName: "getCurrentLocation",
      message: "위치 권한이 거부되었어요."
    });
  }
};
q((e) => O("getCurrentLocation", e), {
  name: "geolocation",
  access: "access"
}, Zt);
var fn = class extends W {
  constructor() {
    super({
      methodName: "fetchAlbumPhotos",
      message: "사진첩 권한이 거부되었어요."
    });
  }
};
q((e) => O("fetchAlbumPhotos", e != null ? e : {}), {
  name: "photos",
  access: "read"
}, fn);
var En = class extends W {
  constructor() {
    super({
      methodName: "openCamera",
      message: "카메라 권한이 거부되었어요."
    });
  }
};
q((e) => O("openCamera", e != null ? e : {}), {
  name: "camera",
  access: "access"
}, En);
const hn = Object.assign(({ onEvent: e, onError: t }) => F("hingeStateChange", {
  onEvent: e,
  onError: t
}), {
  MIN_TOSS_APP_VERSION: {
    android: "5.283.0",
    ios: "5.282.0"
  },
  isSupported: () => w("isSubscribeHingeStateSupported")
}), nt = Zt;
Object.assign((e) => {
  let t = null, r = !1;
  return O("requestPermission", {
    name: "geolocation",
    access: "access"
  }).then((s) => {
    if (!r) {
      if (s === "denied") {
        e.onError(new nt());
        return;
      }
      t = F("startUpdateLocation", {
        params: e.options,
        onEvent: e.onEvent,
        onError: (n) => {
          const c = new nt();
          return n instanceof Error && n.name === c.name ? e.onError(c) : e.onError(n);
        }
      });
    }
  }).catch((s) => {
    e.onError(s);
  }), () => {
    r = !0, t == null || t(), t = null;
  };
}, {
  getPermission: () => O("getPermission", {
    name: "geolocation",
    access: "access"
  }),
  openPermissionDialog: () => O("openPermissionDialog", {
    name: "geolocation",
    access: "access"
  })
});
m(ln, "isFetchAlbumItemsSupported"), m(pn, "isGetFoldableDisplayInfoSupported"), m(hn, "isSubscribeHingeStateSupported");
const Sn = Object.assign(async () => (await O("getServerTime")).serverTime, {
  MIN_TOSS_APP_VERSION: {
    android: "5.245.0",
    ios: "5.245.0"
  },
  isSupported: () => w("isGetServerTimeSupported")
}), In = (e) => O("openAppUpdateDialog", e != null ? e : {});
m(Sn, "isGetServerTimeSupported"), m(In, "isOpenAppUpdateDialogSupported");
const On = Object.assign((e) => O("openPDFViewer", e), {
  MIN_TOSS_APP_VERSION: {
    android: "5.261.0",
    ios: "5.261.0"
  },
  isSupported: () => w("isOpenPDFViewerSupported")
}), it = {
  android: "5.218.0",
  ios: "5.216.0"
}, Jt = Object.assign(async (e) => {
  if (!Jt.isSupported()) {
    console.warn("saveBase64Data is not supported in this app version");
    return;
  }
  await O("saveBase64Data", e);
}, {
  MIN_TOSS_APP_VERSION: it,
  isSupported: () => $(it)
});
m(Jt), m(On, "isOpenPDFViewerSupported");
const ot = {
  android: "5.221.0",
  ios: "5.221.0"
}, Qt = Object.assign(async () => {
  if (Qt.isSupported())
    return O("getGameCenterGameProfile");
}, {
  MIN_TOSS_APP_VERSION: ot,
  isSupported: () => $(ot)
}), at = {
  android: "5.221.0",
  ios: "5.221.0"
}, er = Object.assign(async () => {
  if (er.isSupported())
    return O("openGameCenterLeaderboard");
}, {
  MIN_TOSS_APP_VERSION: at,
  isSupported: () => $(at)
}), ct = {
  android: "5.221.0",
  ios: "5.221.0"
}, tr = Object.assign(async (e) => {
  if (tr.isSupported())
    return O("submitGameCenterLeaderBoardScore", e);
}, {
  MIN_TOSS_APP_VERSION: ct,
  isSupported: () => $(ct)
});
m(er), m(tr), m(Qt);
const J = {
  android: "5.219.0",
  ios: "5.219.0"
}, ut = {
  android: "5.234.0",
  ios: "5.231.0"
}, lt = {
  android: "5.231.0",
  ios: "5.231.0"
}, dt = {
  android: "5.233.0",
  ios: "5.233.0"
}, pt = {
  android: "5.253.0",
  ios: "5.250.0"
}, Ne = {
  android: "5.248.0",
  ios: "5.249.0"
}, Rn = Object.assign((e) => O("completeProductGrant", e.params), {
  MIN_TOSS_APP_VERSION: dt,
  isSupported: () => $(dt)
}), _n = Object.assign((e) => {
  var a;
  const t = () => {
  };
  if (!$(J)) return t;
  const { options: r, onEvent: s, onError: n } = e, c = (a = r.sku) != null ? a : r.productId;
  if (!w("isRequestOneTimePurchaseSupported"))
    return O("iapCreateOneTimePurchaseOrder", { productId: c }).then((u) => {
      Promise.resolve(r.processProductGrant({ orderId: u.orderId })).then(() => {
        s({
          type: "success",
          data: u
        });
      }).catch((i) => {
        n(i);
      });
    }).catch((u) => {
      n(u);
    }), t;
  let o = !1;
  const l = (u) => {
    o || (o = !0, n(u));
  };
  return F("requestOneTimePurchase", {
    params: { sku: c },
    onEvent: async (u) => {
      if (u.type === "purchased") {
        let i;
        try {
          i = await r.processProductGrant({ orderId: u.data.orderId });
        } catch (E) {
          const g = O("processProductGrant", {
            orderId: u.data.orderId,
            isProductGranted: !1
          }).catch(l);
          l(E), await g;
          return;
        }
        await O("processProductGrant", {
          orderId: u.data.orderId,
          isProductGranted: i
        }).catch(l);
      } else o || s(u);
    },
    onError: l
  });
}, {
  MIN_TOSS_APP_VERSION: J,
  isSupported: () => $(J)
}), gn = Object.assign((e) => {
  const t = () => {
  };
  if (!$(Ne)) return t;
  const { options: r, onEvent: s, onError: n } = e;
  let c = !1;
  const o = (i) => {
    c || (c = !0, n(i));
  }, { sku: l, offerId: a, processProductGrant: u } = r;
  return F("requestSubscriptionPurchase", {
    params: {
      sku: l,
      offerId: a != null ? a : null
    },
    onEvent: async (i) => {
      if (i.type === "purchased") {
        let E;
        try {
          E = await u({
            orderId: i.data.orderId,
            subscriptionId: i.data.subscriptionId
          });
        } catch (g) {
          const D = O("processProductGrant", {
            orderId: i.data.orderId,
            isProductGranted: !1
          }).catch(o);
          o(g), await D;
          return;
        }
        await O("processProductGrant", {
          orderId: i.data.orderId,
          isProductGranted: E
        }).catch(o);
      } else c || s(i);
    },
    onError: o
  });
}, {
  MIN_TOSS_APP_VERSION: Ne,
  isSupported: () => $(Ne)
}), Nn = Object.assign((e = {}) => O("getCompletedOrRefundedOrders", e), {
  MIN_TOSS_APP_VERSION: lt,
  isSupported: () => $(lt)
}), mn = Object.assign(() => O("getPendingOrders"), {
  MIN_TOSS_APP_VERSION: ut,
  isSupported: () => $(ut)
}), Pn = Object.assign(() => O("iapGetProductItemList"), {
  MIN_TOSS_APP_VERSION: J,
  isSupported: () => $(J)
}), An = Object.assign((e) => O("getSubscriptionInfo", e), {
  MIN_TOSS_APP_VERSION: pt,
  isSupported: () => $(pt)
});
m(_n), m(gn), m(Pn), m(mn), m(Nn), m(Rn), m(An);
const ft = {
  android: "5.255.0",
  ios: "5.255.0"
}, vn = Object.assign((e) => F("requestNotificationAgreement", {
  params: e.options,
  onEvent: (t) => e.onEvent(t),
  onError: (t) => {
    e.onError(t);
  }
}), {
  MIN_TOSS_APP_VERSION: ft,
  isSupported: () => $(ft)
});
m(vn);
const rr = {
  android: "5.232.0",
  ios: "5.232.0"
};
function Et() {
  return $(rr);
}
function yn(e) {
  return typeof e == "object" && e !== null && "code" in e && typeof e.code == "string" && "message" in e && typeof e.message == "string";
}
const me = Object.assign(async (e) => {
  if (Et())
    try {
      const t = await O("grantPromotionReward", e);
      return t.key ? t : "ERROR";
    } catch (t) {
      return yn(t) ? {
        errorCode: t.code,
        message: t.message
      } : "ERROR";
    }
}, {
  MIN_TOSS_APP_VERSION: rr,
  isSupported: Et
}), sr = {
  android: "5.223.0",
  ios: "5.223.0"
};
function ht() {
  return $(sr);
}
const bn = Object.assign((e) => ht() ? F("contactsViral", {
  params: e.options,
  onEvent: e.onEvent,
  onError: (t) => e.onError(t)
}) : () => {
}, {
  MIN_TOSS_APP_VERSION: sr,
  isSupported: ht
});
function St(e, t) {
  const r = new Error(t);
  return r.name = e, r.code = e, r;
}
m(Object.assign(async (e) => {
  const t = await me({ params: e });
  if (t === "ERROR" || t === void 0) throw St("UNKNOWN_ERROR", "리워드 지급 중 알 수 없는 오류가 발생했어요.");
  if ("errorCode" in t) throw St(t.errorCode, t.message);
  return t;
}, {
  isSupported: me.isSupported,
  MIN_TOSS_APP_VERSION: me.MIN_TOSS_APP_VERSION
})), m(bn);
const $n = Object.assign(() => O("requestMiniAppReview"), {
  MIN_TOSS_APP_VERSION: {
    android: "5.253.0",
    ios: "5.253.0"
  },
  isSupported: () => w("isRequestReviewSupported")
});
m($n, "isRequestReviewSupported");
const It = {
  android: "5.215.0",
  ios: "5.215.0"
}, nr = Object.assign(async (e) => {
  if (nr.isSupported())
    return O("setDeviceOrientation", e);
}, {
  MIN_TOSS_APP_VERSION: It,
  isSupported: () => $(It)
});
m(nr);
const Tn = Object.assign((e) => O("getStorageItems", { keys: e }), { MIN_TOSS_APP_VERSION: {
  android: "5.270.0",
  ios: "5.270.0"
} }), wn = Object.assign((e) => O("setStorageItems", { items: e }), { MIN_TOSS_APP_VERSION: {
  android: "5.270.0",
  ios: "5.270.0"
} });
m(Tn, "isGetStorageItemsSupported"), m(wn, "isSetStorageItemsSupported");
const Ot = {
  android: "5.237.0",
  ios: "5.237.0"
}, ir = Object.assign(async () => {
  if (ir.isSupported())
    return O("getIsTossLoginIntegratedService");
}, {
  MIN_TOSS_APP_VERSION: Ot,
  isSupported: () => $(Ot)
}), Rt = {
  android: "5.233.0",
  ios: "5.233.0"
}, or = Object.assign(async (e) => {
  if (!or.isSupported()) {
    console.warn("appsInTossSignTossCert is not supported in this app version");
    return;
  }
  await O("appsInTossSignTossCert", e);
}, {
  MIN_TOSS_APP_VERSION: Rt,
  isSupported: () => $(Rt)
});
m(ir), m(or);
const Ln = {
  android: "5.256.0",
  ios: "5.256.0"
};
function _t() {
  return w("isRequestTossPayPaysBillingSupported");
}
function ar(e) {
  return O("requestTossPayPaysBilling", e.params);
}
const Cn = Object.assign(async (e) => {
  if (!_t()) {
    console.warn("requestTossPayPaysBilling is not supported in this app version");
    return;
  }
  return ar(e);
}, {
  MIN_TOSS_APP_VERSION: Ln,
  isSupported: _t
});
m(Object.assign(async (e) => await ar({ params: e }), { MIN_TOSS_APP_VERSION: Cn.MIN_TOSS_APP_VERSION }), "isRequestTossPayPaysBillingSupported");
const gt = Object.assign((e) => O("getAppsInTossTransferResult", e), { MIN_TOSS_APP_VERSION: {
  android: "5.277.0",
  ios: "5.277.0"
} }), Nt = Object.assign((e) => O("startAppsInTossTransfer", e != null ? e : {}), { MIN_TOSS_APP_VERSION: {
  android: "5.277.0",
  ios: "5.277.0"
} }), Mn = /* @__PURE__ */ new Map([
  ["4300", "TRANSFER_NOT_FOUND"],
  ["4301", "SERVICE_UNAVAILABLE"],
  ["4302", "FEATURE_NOT_APPROVED"],
  ["4303", "INVALID_PARAMS"],
  ["4304", "ISSUE_REJECTED"],
  ["INVALID_REQUEST", "INVALID_PARAMS"]
]);
function mt(e) {
  var n;
  const t = e instanceof Error ? e : new Error(String(e)), r = "code" in t ? t.code : void 0, s = (n = Mn.get(String(r))) != null ? n : "UNKNOWN_ERROR";
  throw Object.assign(new Error(t.message, { cause: t }), {
    name: s,
    code: s
  });
}
m(Object.assign((e) => Nt(e).catch(mt), { MIN_TOSS_APP_VERSION: Nt.MIN_TOSS_APP_VERSION }), "isStartAppsInTossTransferSupported"), m(Object.assign((e) => gt(e).catch(mt), { MIN_TOSS_APP_VERSION: gt.MIN_TOSS_APP_VERSION }), "isStartAppsInTossTransferSupported");
const Pt = {
  android: "5.232.0",
  ios: "5.232.0"
}, le = Object.assign(async () => {
  if (le.isSupported())
    try {
      const e = await O("getAnonymousKey");
      return e.type === "HASH" ? e : "ERROR";
    } catch {
      return "ERROR";
    }
}, {
  MIN_TOSS_APP_VERSION: Pt,
  isSupported: () => $(Pt)
}), cr = Object.assign(async (e) => {
  if (cr.isSupported())
    return await O("getConsentedUserData", e);
}, {
  MIN_TOSS_APP_VERSION: {
    android: "5.264.0",
    ios: "5.264.0"
  },
  isSupported: () => w("isGetConsentedUserDataSupported")
}), Dn = Object.assign(async (e) => await O("getDeclaredAgeRange", e), {
  MIN_TOSS_APP_VERSION: { ios: "5.266.0" },
  MIN_OS_VERSION: { ios: "26.0" },
  isSupported: () => w("isGetDeclaredAgeRangeSupported")
});
function Vn(e) {
  const t = new Error(e);
  return t.name = "UNKNOWN_ERROR", t.code = "UNKNOWN_ERROR", t;
}
m(Object.assign(async () => {
  const e = await le();
  if (e === "ERROR") throw Vn("사용자 키 조회 중 알 수 없는 오류가 발생했어요.");
  return e;
}, {
  isSupported: le.isSupported,
  MIN_TOSS_APP_VERSION: le.MIN_TOSS_APP_VERSION
})), m(cr, "isGetConsentedUserDataSupported"), m(Dn, "isGetDeclaredAgeRangeSupported");
const Y = "ait.v2.live.179268491ddc4113";
function Te(e) {
  return typeof e == "string" && e.indexOf("ait.") === 0;
}
function At(e) {
  try {
    return !!(e && typeof e.isSupported == "function" && e.isSupported());
  } catch {
    return !1;
  }
}
const ur = /* @__PURE__ */ function() {
  let e = !1, t = !1;
  function r() {
    if (Te(Y) && !(e || t) && At(Je)) {
      t = !0;
      try {
        Je({
          options: { adGroupId: Y },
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
  function s() {
    return Te(Y) && e && At(Qe);
  }
  function n(c) {
    const o = typeof c == "function" ? c : function() {
    };
    if (!s()) {
      o(!1), r();
      return;
    }
    let l = !1;
    const a = (u) => {
      l || (l = !0, e = !1, o(u), r());
    };
    try {
      Qe({
        options: { adGroupId: Y },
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
  return { preload: r, show: n };
}();
window.GameAds = {
  isReady() {
    return Te(Y);
  },
  showInterstitial(e) {
    ur.show(e);
  }
};
function vt() {
  ur.preload();
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", vt) : vt();
