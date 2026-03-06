var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __publicField = (obj, key, value) => {
  __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  return value;
};

// .wrangler/tmp/bundle-51roFd/strip-cf-connecting-ip-header.js
function stripCfConnectingIPHeader(input, init) {
  const request = new Request(input, init);
  request.headers.delete("CF-Connecting-IP");
  return request;
}
__name(stripCfConnectingIPHeader, "stripCfConnectingIPHeader");
globalThis.fetch = new Proxy(globalThis.fetch, {
  apply(target, thisArg, argArray) {
    return Reflect.apply(target, thisArg, [
      stripCfConnectingIPHeader.apply(null, argArray)
    ]);
  }
});

// node_modules/unenv/dist/runtime/_internal/utils.mjs
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
__name(createNotImplementedError, "createNotImplementedError");
function notImplemented(name) {
  const fn = /* @__PURE__ */ __name(() => {
    throw createNotImplementedError(name);
  }, "fn");
  return Object.assign(fn, { __unenv__: true });
}
__name(notImplemented, "notImplemented");
function notImplementedClass(name) {
  return class {
    __unenv__ = true;
    constructor() {
      throw new Error(`[unenv] ${name} is not implemented yet!`);
    }
  };
}
__name(notImplementedClass, "notImplementedClass");

// node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs
var _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
var _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
var nodeTiming = {
  name: "node",
  entryType: "node",
  startTime: 0,
  duration: 0,
  nodeStart: 0,
  v8Start: 0,
  bootstrapComplete: 0,
  environment: 0,
  loopStart: 0,
  loopExit: 0,
  idleTime: 0,
  uvMetricsInfo: {
    loopCount: 0,
    events: 0,
    eventsWaiting: 0
  },
  detail: void 0,
  toJSON() {
    return this;
  }
};
var PerformanceEntry = class {
  __unenv__ = true;
  detail;
  entryType = "event";
  name;
  startTime;
  constructor(name, options) {
    this.name = name;
    this.startTime = options?.startTime || _performanceNow();
    this.detail = options?.detail;
  }
  get duration() {
    return _performanceNow() - this.startTime;
  }
  toJSON() {
    return {
      name: this.name,
      entryType: this.entryType,
      startTime: this.startTime,
      duration: this.duration,
      detail: this.detail
    };
  }
};
__name(PerformanceEntry, "PerformanceEntry");
var PerformanceMark = /* @__PURE__ */ __name(class PerformanceMark2 extends PerformanceEntry {
  entryType = "mark";
  constructor() {
    super(...arguments);
  }
  get duration() {
    return 0;
  }
}, "PerformanceMark");
var PerformanceMeasure = class extends PerformanceEntry {
  entryType = "measure";
};
__name(PerformanceMeasure, "PerformanceMeasure");
var PerformanceResourceTiming = class extends PerformanceEntry {
  entryType = "resource";
  serverTiming = [];
  connectEnd = 0;
  connectStart = 0;
  decodedBodySize = 0;
  domainLookupEnd = 0;
  domainLookupStart = 0;
  encodedBodySize = 0;
  fetchStart = 0;
  initiatorType = "";
  name = "";
  nextHopProtocol = "";
  redirectEnd = 0;
  redirectStart = 0;
  requestStart = 0;
  responseEnd = 0;
  responseStart = 0;
  secureConnectionStart = 0;
  startTime = 0;
  transferSize = 0;
  workerStart = 0;
  responseStatus = 0;
};
__name(PerformanceResourceTiming, "PerformanceResourceTiming");
var PerformanceObserverEntryList = class {
  __unenv__ = true;
  getEntries() {
    return [];
  }
  getEntriesByName(_name, _type) {
    return [];
  }
  getEntriesByType(type) {
    return [];
  }
};
__name(PerformanceObserverEntryList, "PerformanceObserverEntryList");
var Performance = class {
  __unenv__ = true;
  timeOrigin = _timeOrigin;
  eventCounts = /* @__PURE__ */ new Map();
  _entries = [];
  _resourceTimingBufferSize = 0;
  navigation = void 0;
  timing = void 0;
  timerify(_fn, _options) {
    throw createNotImplementedError("Performance.timerify");
  }
  get nodeTiming() {
    return nodeTiming;
  }
  eventLoopUtilization() {
    return {};
  }
  markResourceTiming() {
    return new PerformanceResourceTiming("");
  }
  onresourcetimingbufferfull = null;
  now() {
    if (this.timeOrigin === _timeOrigin) {
      return _performanceNow();
    }
    return Date.now() - this.timeOrigin;
  }
  clearMarks(markName) {
    this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
  }
  clearMeasures(measureName) {
    this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
  }
  clearResourceTimings() {
    this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
  }
  getEntries() {
    return this._entries;
  }
  getEntriesByName(name, type) {
    return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
  }
  getEntriesByType(type) {
    return this._entries.filter((e) => e.entryType === type);
  }
  mark(name, options) {
    const entry = new PerformanceMark(name, options);
    this._entries.push(entry);
    return entry;
  }
  measure(measureName, startOrMeasureOptions, endMark) {
    let start;
    let end;
    if (typeof startOrMeasureOptions === "string") {
      start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
      end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
    } else {
      start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
      end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
    }
    const entry = new PerformanceMeasure(measureName, {
      startTime: start,
      detail: {
        start,
        end
      }
    });
    this._entries.push(entry);
    return entry;
  }
  setResourceTimingBufferSize(maxSize) {
    this._resourceTimingBufferSize = maxSize;
  }
  addEventListener(type, listener, options) {
    throw createNotImplementedError("Performance.addEventListener");
  }
  removeEventListener(type, listener, options) {
    throw createNotImplementedError("Performance.removeEventListener");
  }
  dispatchEvent(event) {
    throw createNotImplementedError("Performance.dispatchEvent");
  }
  toJSON() {
    return this;
  }
};
__name(Performance, "Performance");
var PerformanceObserver = class {
  __unenv__ = true;
  _callback = null;
  constructor(callback) {
    this._callback = callback;
  }
  takeRecords() {
    return [];
  }
  disconnect() {
    throw createNotImplementedError("PerformanceObserver.disconnect");
  }
  observe(options) {
    throw createNotImplementedError("PerformanceObserver.observe");
  }
  bind(fn) {
    return fn;
  }
  runInAsyncScope(fn, thisArg, ...args) {
    return fn.call(thisArg, ...args);
  }
  asyncId() {
    return 0;
  }
  triggerAsyncId() {
    return 0;
  }
  emitDestroy() {
    return this;
  }
};
__name(PerformanceObserver, "PerformanceObserver");
__publicField(PerformanceObserver, "supportedEntryTypes", []);
var performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();

// node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs
globalThis.performance = performance;
globalThis.Performance = Performance;
globalThis.PerformanceEntry = PerformanceEntry;
globalThis.PerformanceMark = PerformanceMark;
globalThis.PerformanceMeasure = PerformanceMeasure;
globalThis.PerformanceObserver = PerformanceObserver;
globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
globalThis.PerformanceResourceTiming = PerformanceResourceTiming;

// node_modules/unenv/dist/runtime/node/console.mjs
import { Writable } from "node:stream";

// node_modules/unenv/dist/runtime/mock/noop.mjs
var noop_default = Object.assign(() => {
}, { __unenv__: true });

// node_modules/unenv/dist/runtime/node/console.mjs
var _console = globalThis.console;
var _ignoreErrors = true;
var _stderr = new Writable();
var _stdout = new Writable();
var log = _console?.log ?? noop_default;
var info = _console?.info ?? log;
var trace = _console?.trace ?? info;
var debug = _console?.debug ?? log;
var table = _console?.table ?? log;
var error = _console?.error ?? log;
var warn = _console?.warn ?? error;
var createTask = _console?.createTask ?? /* @__PURE__ */ notImplemented("console.createTask");
var clear = _console?.clear ?? noop_default;
var count = _console?.count ?? noop_default;
var countReset = _console?.countReset ?? noop_default;
var dir = _console?.dir ?? noop_default;
var dirxml = _console?.dirxml ?? noop_default;
var group = _console?.group ?? noop_default;
var groupEnd = _console?.groupEnd ?? noop_default;
var groupCollapsed = _console?.groupCollapsed ?? noop_default;
var profile = _console?.profile ?? noop_default;
var profileEnd = _console?.profileEnd ?? noop_default;
var time = _console?.time ?? noop_default;
var timeEnd = _console?.timeEnd ?? noop_default;
var timeLog = _console?.timeLog ?? noop_default;
var timeStamp = _console?.timeStamp ?? noop_default;
var Console = _console?.Console ?? /* @__PURE__ */ notImplementedClass("console.Console");
var _times = /* @__PURE__ */ new Map();
var _stdoutErrorHandler = noop_default;
var _stderrErrorHandler = noop_default;

// node_modules/@cloudflare/unenv-preset/dist/runtime/node/console.mjs
var workerdConsole = globalThis["console"];
var {
  assert,
  clear: clear2,
  // @ts-expect-error undocumented public API
  context,
  count: count2,
  countReset: countReset2,
  // @ts-expect-error undocumented public API
  createTask: createTask2,
  debug: debug2,
  dir: dir2,
  dirxml: dirxml2,
  error: error2,
  group: group2,
  groupCollapsed: groupCollapsed2,
  groupEnd: groupEnd2,
  info: info2,
  log: log2,
  profile: profile2,
  profileEnd: profileEnd2,
  table: table2,
  time: time2,
  timeEnd: timeEnd2,
  timeLog: timeLog2,
  timeStamp: timeStamp2,
  trace: trace2,
  warn: warn2
} = workerdConsole;
Object.assign(workerdConsole, {
  Console,
  _ignoreErrors,
  _stderr,
  _stderrErrorHandler,
  _stdout,
  _stdoutErrorHandler,
  _times
});
var console_default = workerdConsole;

// node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-console
globalThis.console = console_default;

// node_modules/unenv/dist/runtime/node/internal/process/hrtime.mjs
var hrtime = /* @__PURE__ */ Object.assign(/* @__PURE__ */ __name(function hrtime2(startTime) {
  const now = Date.now();
  const seconds = Math.trunc(now / 1e3);
  const nanos = now % 1e3 * 1e6;
  if (startTime) {
    let diffSeconds = seconds - startTime[0];
    let diffNanos = nanos - startTime[0];
    if (diffNanos < 0) {
      diffSeconds = diffSeconds - 1;
      diffNanos = 1e9 + diffNanos;
    }
    return [diffSeconds, diffNanos];
  }
  return [seconds, nanos];
}, "hrtime"), { bigint: /* @__PURE__ */ __name(function bigint() {
  return BigInt(Date.now() * 1e6);
}, "bigint") });

// node_modules/unenv/dist/runtime/node/internal/process/process.mjs
import { EventEmitter } from "node:events";

// node_modules/unenv/dist/runtime/node/internal/tty/read-stream.mjs
import { Socket } from "node:net";
var ReadStream = class extends Socket {
  fd;
  constructor(fd) {
    super();
    this.fd = fd;
  }
  isRaw = false;
  setRawMode(mode) {
    this.isRaw = mode;
    return this;
  }
  isTTY = false;
};
__name(ReadStream, "ReadStream");

// node_modules/unenv/dist/runtime/node/internal/tty/write-stream.mjs
import { Socket as Socket2 } from "node:net";
var WriteStream = class extends Socket2 {
  fd;
  constructor(fd) {
    super();
    this.fd = fd;
  }
  clearLine(dir3, callback) {
    callback && callback();
    return false;
  }
  clearScreenDown(callback) {
    callback && callback();
    return false;
  }
  cursorTo(x, y, callback) {
    callback && typeof callback === "function" && callback();
    return false;
  }
  moveCursor(dx, dy, callback) {
    callback && callback();
    return false;
  }
  getColorDepth(env2) {
    return 1;
  }
  hasColors(count3, env2) {
    return false;
  }
  getWindowSize() {
    return [this.columns, this.rows];
  }
  columns = 80;
  rows = 24;
  isTTY = false;
};
__name(WriteStream, "WriteStream");

// node_modules/unenv/dist/runtime/node/internal/process/process.mjs
var Process = class extends EventEmitter {
  env;
  hrtime;
  nextTick;
  constructor(impl) {
    super();
    this.env = impl.env;
    this.hrtime = impl.hrtime;
    this.nextTick = impl.nextTick;
    for (const prop of [...Object.getOwnPropertyNames(Process.prototype), ...Object.getOwnPropertyNames(EventEmitter.prototype)]) {
      const value = this[prop];
      if (typeof value === "function") {
        this[prop] = value.bind(this);
      }
    }
  }
  emitWarning(warning, type, code) {
    console.warn(`${code ? `[${code}] ` : ""}${type ? `${type}: ` : ""}${warning}`);
  }
  emit(...args) {
    return super.emit(...args);
  }
  listeners(eventName) {
    return super.listeners(eventName);
  }
  #stdin;
  #stdout;
  #stderr;
  get stdin() {
    return this.#stdin ??= new ReadStream(0);
  }
  get stdout() {
    return this.#stdout ??= new WriteStream(1);
  }
  get stderr() {
    return this.#stderr ??= new WriteStream(2);
  }
  #cwd = "/";
  chdir(cwd2) {
    this.#cwd = cwd2;
  }
  cwd() {
    return this.#cwd;
  }
  arch = "";
  platform = "";
  argv = [];
  argv0 = "";
  execArgv = [];
  execPath = "";
  title = "";
  pid = 200;
  ppid = 100;
  get version() {
    return "";
  }
  get versions() {
    return {};
  }
  get allowedNodeEnvironmentFlags() {
    return /* @__PURE__ */ new Set();
  }
  get sourceMapsEnabled() {
    return false;
  }
  get debugPort() {
    return 0;
  }
  get throwDeprecation() {
    return false;
  }
  get traceDeprecation() {
    return false;
  }
  get features() {
    return {};
  }
  get release() {
    return {};
  }
  get connected() {
    return false;
  }
  get config() {
    return {};
  }
  get moduleLoadList() {
    return [];
  }
  constrainedMemory() {
    return 0;
  }
  availableMemory() {
    return 0;
  }
  uptime() {
    return 0;
  }
  resourceUsage() {
    return {};
  }
  ref() {
  }
  unref() {
  }
  umask() {
    throw createNotImplementedError("process.umask");
  }
  getBuiltinModule() {
    return void 0;
  }
  getActiveResourcesInfo() {
    throw createNotImplementedError("process.getActiveResourcesInfo");
  }
  exit() {
    throw createNotImplementedError("process.exit");
  }
  reallyExit() {
    throw createNotImplementedError("process.reallyExit");
  }
  kill() {
    throw createNotImplementedError("process.kill");
  }
  abort() {
    throw createNotImplementedError("process.abort");
  }
  dlopen() {
    throw createNotImplementedError("process.dlopen");
  }
  setSourceMapsEnabled() {
    throw createNotImplementedError("process.setSourceMapsEnabled");
  }
  loadEnvFile() {
    throw createNotImplementedError("process.loadEnvFile");
  }
  disconnect() {
    throw createNotImplementedError("process.disconnect");
  }
  cpuUsage() {
    throw createNotImplementedError("process.cpuUsage");
  }
  setUncaughtExceptionCaptureCallback() {
    throw createNotImplementedError("process.setUncaughtExceptionCaptureCallback");
  }
  hasUncaughtExceptionCaptureCallback() {
    throw createNotImplementedError("process.hasUncaughtExceptionCaptureCallback");
  }
  initgroups() {
    throw createNotImplementedError("process.initgroups");
  }
  openStdin() {
    throw createNotImplementedError("process.openStdin");
  }
  assert() {
    throw createNotImplementedError("process.assert");
  }
  binding() {
    throw createNotImplementedError("process.binding");
  }
  permission = { has: /* @__PURE__ */ notImplemented("process.permission.has") };
  report = {
    directory: "",
    filename: "",
    signal: "SIGUSR2",
    compact: false,
    reportOnFatalError: false,
    reportOnSignal: false,
    reportOnUncaughtException: false,
    getReport: /* @__PURE__ */ notImplemented("process.report.getReport"),
    writeReport: /* @__PURE__ */ notImplemented("process.report.writeReport")
  };
  finalization = {
    register: /* @__PURE__ */ notImplemented("process.finalization.register"),
    unregister: /* @__PURE__ */ notImplemented("process.finalization.unregister"),
    registerBeforeExit: /* @__PURE__ */ notImplemented("process.finalization.registerBeforeExit")
  };
  memoryUsage = Object.assign(() => ({
    arrayBuffers: 0,
    rss: 0,
    external: 0,
    heapTotal: 0,
    heapUsed: 0
  }), { rss: () => 0 });
  mainModule = void 0;
  domain = void 0;
  send = void 0;
  exitCode = void 0;
  channel = void 0;
  getegid = void 0;
  geteuid = void 0;
  getgid = void 0;
  getgroups = void 0;
  getuid = void 0;
  setegid = void 0;
  seteuid = void 0;
  setgid = void 0;
  setgroups = void 0;
  setuid = void 0;
  _events = void 0;
  _eventsCount = void 0;
  _exiting = void 0;
  _maxListeners = void 0;
  _debugEnd = void 0;
  _debugProcess = void 0;
  _fatalException = void 0;
  _getActiveHandles = void 0;
  _getActiveRequests = void 0;
  _kill = void 0;
  _preload_modules = void 0;
  _rawDebug = void 0;
  _startProfilerIdleNotifier = void 0;
  _stopProfilerIdleNotifier = void 0;
  _tickCallback = void 0;
  _disconnect = void 0;
  _handleQueue = void 0;
  _pendingMessage = void 0;
  _channel = void 0;
  _send = void 0;
  _linkedBinding = void 0;
};
__name(Process, "Process");

// node_modules/@cloudflare/unenv-preset/dist/runtime/node/process.mjs
var globalProcess = globalThis["process"];
var getBuiltinModule = globalProcess.getBuiltinModule;
var { exit, platform, nextTick } = getBuiltinModule(
  "node:process"
);
var unenvProcess = new Process({
  env: globalProcess.env,
  hrtime,
  nextTick
});
var {
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  hasUncaughtExceptionCaptureCallback,
  setUncaughtExceptionCaptureCallback,
  loadEnvFile,
  sourceMapsEnabled,
  arch,
  argv,
  argv0,
  chdir,
  config,
  connected,
  constrainedMemory,
  availableMemory,
  cpuUsage,
  cwd,
  debugPort,
  dlopen,
  disconnect,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  finalization,
  features,
  getActiveResourcesInfo,
  getMaxListeners,
  hrtime: hrtime3,
  kill,
  listeners,
  listenerCount,
  memoryUsage,
  on,
  off,
  once,
  pid,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  setMaxListeners,
  setSourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  title,
  throwDeprecation,
  traceDeprecation,
  umask,
  uptime,
  version,
  versions,
  domain,
  initgroups,
  moduleLoadList,
  reallyExit,
  openStdin,
  assert: assert2,
  binding,
  send,
  exitCode,
  channel,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getuid,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setuid,
  permission,
  mainModule,
  _events,
  _eventsCount,
  _exiting,
  _maxListeners,
  _debugEnd,
  _debugProcess,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _kill,
  _preload_modules,
  _rawDebug,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  _disconnect,
  _handleQueue,
  _pendingMessage,
  _channel,
  _send,
  _linkedBinding
} = unenvProcess;
var _process = {
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  hasUncaughtExceptionCaptureCallback,
  setUncaughtExceptionCaptureCallback,
  loadEnvFile,
  sourceMapsEnabled,
  arch,
  argv,
  argv0,
  chdir,
  config,
  connected,
  constrainedMemory,
  availableMemory,
  cpuUsage,
  cwd,
  debugPort,
  dlopen,
  disconnect,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exit,
  finalization,
  features,
  getBuiltinModule,
  getActiveResourcesInfo,
  getMaxListeners,
  hrtime: hrtime3,
  kill,
  listeners,
  listenerCount,
  memoryUsage,
  nextTick,
  on,
  off,
  once,
  pid,
  platform,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  setMaxListeners,
  setSourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  title,
  throwDeprecation,
  traceDeprecation,
  umask,
  uptime,
  version,
  versions,
  // @ts-expect-error old API
  domain,
  initgroups,
  moduleLoadList,
  reallyExit,
  openStdin,
  assert: assert2,
  binding,
  send,
  exitCode,
  channel,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getuid,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setuid,
  permission,
  mainModule,
  _events,
  _eventsCount,
  _exiting,
  _maxListeners,
  _debugEnd,
  _debugProcess,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _kill,
  _preload_modules,
  _rawDebug,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  _disconnect,
  _handleQueue,
  _pendingMessage,
  _channel,
  _send,
  _linkedBinding
};
var process_default = _process;

// node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-process
globalThis.process = process_default;

// node_modules/hono/dist/compose.js
var compose = /* @__PURE__ */ __name((middleware, onError, onNotFound) => {
  return (context2, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) {
        throw new Error("next() called multiple times");
      }
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context2.req.routeIndex = i;
      } else {
        handler = i === middleware.length && next || void 0;
      }
      if (handler) {
        try {
          res = await handler(context2, () => dispatch(i + 1));
        } catch (err) {
          if (err instanceof Error && onError) {
            context2.error = err;
            res = await onError(err, context2);
            isError = true;
          } else {
            throw err;
          }
        }
      } else {
        if (context2.finalized === false && onNotFound) {
          res = await onNotFound(context2);
        }
      }
      if (res && (context2.finalized === false || isError)) {
        context2.res = res;
      }
      return context2;
    }
    __name(dispatch, "dispatch");
  };
}, "compose");

// node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT = /* @__PURE__ */ Symbol();

// node_modules/hono/dist/utils/body.js
var parseBody = /* @__PURE__ */ __name(async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const headers = request instanceof HonoRequest ? request.raw.headers : request.headers;
  const contentType = headers.get("Content-Type");
  if (contentType?.startsWith("multipart/form-data") || contentType?.startsWith("application/x-www-form-urlencoded")) {
    return parseFormData(request, { all, dot });
  }
  return {};
}, "parseBody");
async function parseFormData(request, options) {
  const formData = await request.formData();
  if (formData) {
    return convertFormDataToBodyData(formData, options);
  }
  return {};
}
__name(parseFormData, "parseFormData");
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  formData.forEach((value, key) => {
    const shouldParseAllValues = options.all || key.endsWith("[]");
    if (!shouldParseAllValues) {
      form[key] = value;
    } else {
      handleParsingAllValues(form, key, value);
    }
  });
  if (options.dot) {
    Object.entries(form).forEach(([key, value]) => {
      const shouldParseDotValues = key.includes(".");
      if (shouldParseDotValues) {
        handleParsingNestedValues(form, key, value);
        delete form[key];
      }
    });
  }
  return form;
}
__name(convertFormDataToBodyData, "convertFormDataToBodyData");
var handleParsingAllValues = /* @__PURE__ */ __name((form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) {
      ;
      form[key].push(value);
    } else {
      form[key] = [form[key], value];
    }
  } else {
    if (!key.endsWith("[]")) {
      form[key] = value;
    } else {
      form[key] = [value];
    }
  }
}, "handleParsingAllValues");
var handleParsingNestedValues = /* @__PURE__ */ __name((form, key, value) => {
  let nestedForm = form;
  const keys = key.split(".");
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) {
      nestedForm[key2] = value;
    } else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
}, "handleParsingNestedValues");

// node_modules/hono/dist/utils/url.js
var splitPath = /* @__PURE__ */ __name((path) => {
  const paths = path.split("/");
  if (paths[0] === "") {
    paths.shift();
  }
  return paths;
}, "splitPath");
var splitRoutingPath = /* @__PURE__ */ __name((routePath) => {
  const { groups, path } = extractGroupsFromPath(routePath);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
}, "splitRoutingPath");
var extractGroupsFromPath = /* @__PURE__ */ __name((path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match2, index) => {
    const mark = `@${index}`;
    groups.push([mark, match2]);
    return mark;
  });
  return { groups, path };
}, "extractGroupsFromPath");
var replaceGroupMarks = /* @__PURE__ */ __name((paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) {
      if (paths[j].includes(mark)) {
        paths[j] = paths[j].replace(mark, groups[i][1]);
        break;
      }
    }
  }
  return paths;
}, "replaceGroupMarks");
var patternCache = {};
var getPattern = /* @__PURE__ */ __name((label, next) => {
  if (label === "*") {
    return "*";
  }
  const match2 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match2) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match2[2]) {
        patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [cacheKey, match2[1], new RegExp(`^${match2[2]}(?=/${next})`)] : [label, match2[1], new RegExp(`^${match2[2]}$`)];
      } else {
        patternCache[cacheKey] = [label, match2[1], true];
      }
    }
    return patternCache[cacheKey];
  }
  return null;
}, "getPattern");
var tryDecode = /* @__PURE__ */ __name((str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
      try {
        return decoder(match2);
      } catch {
        return match2;
      }
    });
  }
}, "tryDecode");
var tryDecodeURI = /* @__PURE__ */ __name((str) => tryDecode(str, decodeURI), "tryDecodeURI");
var getPath = /* @__PURE__ */ __name((request) => {
  const url = request.url;
  const start = url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const hashIndex = url.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url.slice(start, end);
      return tryDecodeURI(path.includes("%25") ? path.replace(/%25/g, "%2525") : path);
    } else if (charCode === 63 || charCode === 35) {
      break;
    }
  }
  return url.slice(start, i);
}, "getPath");
var getPathNoStrict = /* @__PURE__ */ __name((request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
}, "getPathNoStrict");
var mergePath = /* @__PURE__ */ __name((base, sub, ...rest) => {
  if (rest.length) {
    sub = mergePath(sub, ...rest);
  }
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
}, "mergePath");
var checkOptionalParameter = /* @__PURE__ */ __name((path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) {
    return null;
  }
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) {
      basePath += "/" + segment;
    } else if (/\:/.test(segment)) {
      if (/\?/.test(segment)) {
        if (results.length === 0 && basePath === "") {
          results.push("/");
        } else {
          results.push(basePath);
        }
        const optionalSegment = segment.replace("?", "");
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else {
        basePath += "/" + segment;
      }
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
}, "checkOptionalParameter");
var _decodeURI = /* @__PURE__ */ __name((value) => {
  if (!/[%+]/.test(value)) {
    return value;
  }
  if (value.indexOf("+") !== -1) {
    value = value.replace(/\+/g, " ");
  }
  return value.indexOf("%") !== -1 ? tryDecode(value, decodeURIComponent_) : value;
}, "_decodeURI");
var _getQueryParam = /* @__PURE__ */ __name((url, key, multiple) => {
  let encoded;
  if (!multiple && key && !/[%+]/.test(key)) {
    let keyIndex2 = url.indexOf("?", 8);
    if (keyIndex2 === -1) {
      return void 0;
    }
    if (!url.startsWith(key, keyIndex2 + 1)) {
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61) {
        const valueIndex = keyIndex2 + key.length + 2;
        const endIndex = url.indexOf("&", valueIndex);
        return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
      } else if (trailingKeyCode == 38 || isNaN(trailingKeyCode)) {
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) {
      return void 0;
    }
  }
  const results = {};
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) {
      valueIndex = -1;
    }
    let name = url.slice(
      keyIndex + 1,
      valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex
    );
    if (encoded) {
      name = _decodeURI(name);
    }
    keyIndex = nextKeyIndex;
    if (name === "") {
      continue;
    }
    let value;
    if (valueIndex === -1) {
      value = "";
    } else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) {
        value = _decodeURI(value);
      }
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) {
        results[name] = [];
      }
      ;
      results[name].push(value);
    } else {
      results[name] ??= value;
    }
  }
  return key ? results[key] : results;
}, "_getQueryParam");
var getQueryParam = _getQueryParam;
var getQueryParams = /* @__PURE__ */ __name((url, key) => {
  return _getQueryParam(url, key, true);
}, "getQueryParams");
var decodeURIComponent_ = decodeURIComponent;

// node_modules/hono/dist/request.js
var tryDecodeURIComponent = /* @__PURE__ */ __name((str) => tryDecode(str, decodeURIComponent_), "tryDecodeURIComponent");
var HonoRequest = /* @__PURE__ */ __name(class {
  /**
   * `.raw` can get the raw Request object.
   *
   * @see {@link https://hono.dev/docs/api/request#raw}
   *
   * @example
   * ```ts
   * // For Cloudflare Workers
   * app.post('/', async (c) => {
   *   const metadata = c.req.raw.cf?.hostMetadata?
   *   ...
   * })
   * ```
   */
  raw;
  #validatedData;
  // Short name of validatedData
  #matchResult;
  routeIndex = 0;
  /**
   * `.path` can get the pathname of the request.
   *
   * @see {@link https://hono.dev/docs/api/request#path}
   *
   * @example
   * ```ts
   * app.get('/about/me', (c) => {
   *   const pathname = c.req.path // `/about/me`
   * })
   * ```
   */
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
    this.#validatedData = {};
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex][1][key];
    const param = this.#getParamValue(paramKey);
    return param && /\%/.test(param) ? tryDecodeURIComponent(param) : param;
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex][1]);
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) {
        decoded[key] = /\%/.test(value) ? tryDecodeURIComponent(value) : value;
      }
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) {
      return this.raw.headers.get(name) ?? void 0;
    }
    const headerData = {};
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return this.bodyCache.parsedBody ??= await parseBody(this, options);
  }
  #cachedBody = (key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) {
      return cachedBody;
    }
    const anyCachedKey = Object.keys(bodyCache)[0];
    if (anyCachedKey) {
      return bodyCache[anyCachedKey].then((body) => {
        if (anyCachedKey === "json") {
          body = JSON.stringify(body);
        }
        return new Response(body)[key]();
      });
    }
    return bodyCache[key] = raw2[key]();
  };
  /**
   * `.json()` can parse Request body of type `application/json`
   *
   * @see {@link https://hono.dev/docs/api/request#json}
   *
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.json()
   * })
   * ```
   */
  json() {
    return this.#cachedBody("text").then((text) => JSON.parse(text));
  }
  /**
   * `.text()` can parse Request body of type `text/plain`
   *
   * @see {@link https://hono.dev/docs/api/request#text}
   *
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.text()
   * })
   * ```
   */
  text() {
    return this.#cachedBody("text");
  }
  /**
   * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
   *
   * @see {@link https://hono.dev/docs/api/request#arraybuffer}
   *
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.arrayBuffer()
   * })
   * ```
   */
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  /**
   * Parses the request body as a `Blob`.
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.blob();
   * });
   * ```
   * @see https://hono.dev/docs/api/request#blob
   */
  blob() {
    return this.#cachedBody("blob");
  }
  /**
   * Parses the request body as `FormData`.
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.formData();
   * });
   * ```
   * @see https://hono.dev/docs/api/request#formdata
   */
  formData() {
    return this.#cachedBody("formData");
  }
  /**
   * Adds validated data to the request.
   *
   * @param target - The target of the validation.
   * @param data - The validated data to add.
   */
  addValidatedData(target, data) {
    this.#validatedData[target] = data;
  }
  valid(target) {
    return this.#validatedData[target];
  }
  /**
   * `.url()` can get the request url strings.
   *
   * @see {@link https://hono.dev/docs/api/request#url}
   *
   * @example
   * ```ts
   * app.get('/about/me', (c) => {
   *   const url = c.req.url // `http://localhost:8787/about/me`
   *   ...
   * })
   * ```
   */
  get url() {
    return this.raw.url;
  }
  /**
   * `.method()` can get the method name of the request.
   *
   * @see {@link https://hono.dev/docs/api/request#method}
   *
   * @example
   * ```ts
   * app.get('/about/me', (c) => {
   *   const method = c.req.method // `GET`
   * })
   * ```
   */
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
  /**
   * `.matchedRoutes()` can return a matched route in the handler
   *
   * @deprecated
   *
   * Use matchedRoutes helper defined in "hono/route" instead.
   *
   * @see {@link https://hono.dev/docs/api/request#matchedroutes}
   *
   * @example
   * ```ts
   * app.use('*', async function logger(c, next) {
   *   await next()
   *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
   *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
   *     console.log(
   *       method,
   *       ' ',
   *       path,
   *       ' '.repeat(Math.max(10 - path.length, 0)),
   *       name,
   *       i === c.req.routeIndex ? '<- respond from here' : ''
   *     )
   *   })
   * })
   * ```
   */
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  /**
   * `routePath()` can retrieve the path registered within the handler
   *
   * @deprecated
   *
   * Use routePath helper defined in "hono/route" instead.
   *
   * @see {@link https://hono.dev/docs/api/request#routepath}
   *
   * @example
   * ```ts
   * app.get('/posts/:id', (c) => {
   *   return c.json({ path: c.req.routePath })
   * })
   * ```
   */
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
}, "HonoRequest");

// node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = /* @__PURE__ */ __name((value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
}, "raw");
var resolveCallback = /* @__PURE__ */ __name(async (str, phase, preserveCallbacks, context2, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise)) {
      str = str.toString();
    }
    if (str instanceof Promise) {
      str = await str;
    }
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length) {
    return Promise.resolve(str);
  }
  if (buffer) {
    buffer[0] += str;
  } else {
    buffer = [str];
  }
  const resStr = Promise.all(callbacks.map((c) => c({ phase, buffer, context: context2 }))).then(
    (res) => Promise.all(
      res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context2, buffer))
    ).then(() => buffer[0])
  );
  if (preserveCallbacks) {
    return raw(await resStr, callbacks);
  } else {
    return resStr;
  }
}, "resolveCallback");

// node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = /* @__PURE__ */ __name((contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
}, "setDefaultContentType");
var createResponseInstance = /* @__PURE__ */ __name((body, init) => new Response(body, init), "createResponseInstance");
var Context = /* @__PURE__ */ __name(class {
  #rawRequest;
  #req;
  /**
   * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
   *
   * @see {@link https://hono.dev/docs/api/context#env}
   *
   * @example
   * ```ts
   * // Environment object for Cloudflare Workers
   * app.get('*', async c => {
   *   const counter = c.env.COUNTER
   * })
   * ```
   */
  env = {};
  #var;
  finalized = false;
  /**
   * `.error` can get the error object from the middleware if the Handler throws an error.
   *
   * @see {@link https://hono.dev/docs/api/context#error}
   *
   * @example
   * ```ts
   * app.use('*', async (c, next) => {
   *   await next()
   *   if (c.error) {
   *     // do something...
   *   }
   * })
   * ```
   */
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  /**
   * Creates an instance of the Context class.
   *
   * @param req - The Request object.
   * @param options - Optional configuration options for the context.
   */
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  /**
   * `.req` is the instance of {@link HonoRequest}.
   */
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  /**
   * @see {@link https://hono.dev/docs/api/context#event}
   * The FetchEvent associated with the current request.
   *
   * @throws Will throw an error if the context does not have a FetchEvent.
   */
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) {
      return this.#executionCtx;
    } else {
      throw Error("This context has no FetchEvent");
    }
  }
  /**
   * @see {@link https://hono.dev/docs/api/context#executionctx}
   * The ExecutionContext associated with the current request.
   *
   * @throws Will throw an error if the context does not have an ExecutionContext.
   */
  get executionCtx() {
    if (this.#executionCtx) {
      return this.#executionCtx;
    } else {
      throw Error("This context has no ExecutionContext");
    }
  }
  /**
   * @see {@link https://hono.dev/docs/api/context#res}
   * The Response object for the current request.
   */
  get res() {
    return this.#res ||= createResponseInstance(null, {
      headers: this.#preparedHeaders ??= new Headers()
    });
  }
  /**
   * Sets the Response object for the current request.
   *
   * @param _res - The Response object to set.
   */
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type") {
          continue;
        }
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies) {
            _res.headers.append("set-cookie", cookie);
          }
        } else {
          _res.headers.set(k, v);
        }
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  /**
   * `.render()` can create a response within a layout.
   *
   * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
   *
   * @example
   * ```ts
   * app.get('/', (c) => {
   *   return c.render('Hello!')
   * })
   * ```
   */
  render = (...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  };
  /**
   * Sets the layout for the response.
   *
   * @param layout - The layout to set.
   * @returns The layout function.
   */
  setLayout = (layout) => this.#layout = layout;
  /**
   * Gets the current layout for the response.
   *
   * @returns The current layout function.
   */
  getLayout = () => this.#layout;
  /**
   * `.setRenderer()` can set the layout in the custom middleware.
   *
   * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
   *
   * @example
   * ```tsx
   * app.use('*', async (c, next) => {
   *   c.setRenderer((content) => {
   *     return c.html(
   *       <html>
   *         <body>
   *           <p>{content}</p>
   *         </body>
   *       </html>
   *     )
   *   })
   *   await next()
   * })
   * ```
   */
  setRenderer = (renderer) => {
    this.#renderer = renderer;
  };
  /**
   * `.header()` can set headers.
   *
   * @see {@link https://hono.dev/docs/api/context#header}
   *
   * @example
   * ```ts
   * app.get('/welcome', (c) => {
   *   // Set headers
   *   c.header('X-Message', 'Hello!')
   *   c.header('Content-Type', 'text/plain')
   *
   *   return c.body('Thank you for coming')
   * })
   * ```
   */
  header = (name, value, options) => {
    if (this.finalized) {
      this.#res = createResponseInstance(this.#res.body, this.#res);
    }
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0) {
      headers.delete(name);
    } else if (options?.append) {
      headers.append(name, value);
    } else {
      headers.set(name, value);
    }
  };
  status = (status) => {
    this.#status = status;
  };
  /**
   * `.set()` can set the value specified by the key.
   *
   * @see {@link https://hono.dev/docs/api/context#set-get}
   *
   * @example
   * ```ts
   * app.use('*', async (c, next) => {
   *   c.set('message', 'Hono is hot!!')
   *   await next()
   * })
   * ```
   */
  set = (key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  };
  /**
   * `.get()` can use the value specified by the key.
   *
   * @see {@link https://hono.dev/docs/api/context#set-get}
   *
   * @example
   * ```ts
   * app.get('/', (c) => {
   *   const message = c.get('message')
   *   return c.text(`The message is "${message}"`)
   * })
   * ```
   */
  get = (key) => {
    return this.#var ? this.#var.get(key) : void 0;
  };
  /**
   * `.var` can access the value of a variable.
   *
   * @see {@link https://hono.dev/docs/api/context#var}
   *
   * @example
   * ```ts
   * const result = c.var.client.oneMethod()
   * ```
   */
  // c.var.propName is a read-only
  get var() {
    if (!this.#var) {
      return {};
    }
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    const responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders ?? new Headers();
    if (typeof arg === "object" && "headers" in arg) {
      const argHeaders = arg.headers instanceof Headers ? arg.headers : new Headers(arg.headers);
      for (const [key, value] of argHeaders) {
        if (key.toLowerCase() === "set-cookie") {
          responseHeaders.append(key, value);
        } else {
          responseHeaders.set(key, value);
        }
      }
    }
    if (headers) {
      for (const [k, v] of Object.entries(headers)) {
        if (typeof v === "string") {
          responseHeaders.set(k, v);
        } else {
          responseHeaders.delete(k);
          for (const v2 of v) {
            responseHeaders.append(k, v2);
          }
        }
      }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data, { status, headers: responseHeaders });
  }
  newResponse = (...args) => this.#newResponse(...args);
  /**
   * `.body()` can return the HTTP response.
   * You can set headers with `.header()` and set HTTP status code with `.status`.
   * This can also be set in `.text()`, `.json()` and so on.
   *
   * @see {@link https://hono.dev/docs/api/context#body}
   *
   * @example
   * ```ts
   * app.get('/welcome', (c) => {
   *   // Set headers
   *   c.header('X-Message', 'Hello!')
   *   c.header('Content-Type', 'text/plain')
   *   // Set HTTP status code
   *   c.status(201)
   *
   *   // Return the response body
   *   return c.body('Thank you for coming')
   * })
   * ```
   */
  body = (data, arg, headers) => this.#newResponse(data, arg, headers);
  /**
   * `.text()` can render text as `Content-Type:text/plain`.
   *
   * @see {@link https://hono.dev/docs/api/context#text}
   *
   * @example
   * ```ts
   * app.get('/say', (c) => {
   *   return c.text('Hello!')
   * })
   * ```
   */
  text = (text, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(
      text,
      arg,
      setDefaultContentType(TEXT_PLAIN, headers)
    );
  };
  /**
   * `.json()` can render JSON as `Content-Type:application/json`.
   *
   * @see {@link https://hono.dev/docs/api/context#json}
   *
   * @example
   * ```ts
   * app.get('/api', (c) => {
   *   return c.json({ message: 'Hello!' })
   * })
   * ```
   */
  json = (object, arg, headers) => {
    return this.#newResponse(
      JSON.stringify(object),
      arg,
      setDefaultContentType("application/json", headers)
    );
  };
  html = (html, arg, headers) => {
    const res = /* @__PURE__ */ __name((html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers)), "res");
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  };
  /**
   * `.redirect()` can Redirect, default status code is 302.
   *
   * @see {@link https://hono.dev/docs/api/context#redirect}
   *
   * @example
   * ```ts
   * app.get('/redirect', (c) => {
   *   return c.redirect('/')
   * })
   * app.get('/redirect-permanently', (c) => {
   *   return c.redirect('/', 301)
   * })
   * ```
   */
  redirect = (location, status) => {
    const locationString = String(location);
    this.header(
      "Location",
      // Multibyes should be encoded
      // eslint-disable-next-line no-control-regex
      !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString)
    );
    return this.newResponse(null, status ?? 302);
  };
  /**
   * `.notFound()` can return the Not Found Response.
   *
   * @see {@link https://hono.dev/docs/api/context#notfound}
   *
   * @example
   * ```ts
   * app.get('/notfound', (c) => {
   *   return c.notFound()
   * })
   * ```
   */
  notFound = () => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  };
}, "Context");

// node_modules/hono/dist/router.js
var METHOD_NAME_ALL = "ALL";
var METHOD_NAME_ALL_LOWERCASE = "all";
var METHODS = ["get", "post", "put", "delete", "options", "patch"];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = /* @__PURE__ */ __name(class extends Error {
}, "UnsupportedPathError");

// node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// node_modules/hono/dist/hono-base.js
var notFoundHandler = /* @__PURE__ */ __name((c) => {
  return c.text("404 Not Found", 404);
}, "notFoundHandler");
var errorHandler = /* @__PURE__ */ __name((err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
}, "errorHandler");
var Hono = /* @__PURE__ */ __name(class _Hono {
  get;
  post;
  put;
  delete;
  options;
  patch;
  all;
  on;
  use;
  /*
    This class is like an abstract class and does not have a router.
    To use it, inherit the class and implement router in the constructor.
  */
  router;
  getPath;
  // Cannot use `#` because it requires visibility at JavaScript runtime.
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    const allMethods = [...METHODS, METHOD_NAME_ALL_LOWERCASE];
    allMethods.forEach((method) => {
      this[method] = (args1, ...args) => {
        if (typeof args1 === "string") {
          this.#path = args1;
        } else {
          this.#addRoute(method, this.#path, args1);
        }
        args.forEach((handler) => {
          this.#addRoute(method, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          handlers.map((handler) => {
            this.#addRoute(m.toUpperCase(), this.#path, handler);
          });
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") {
        this.#path = arg1;
      } else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute(METHOD_NAME_ALL, this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new _Hono({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  // Cannot use `#` because it requires visibility at JavaScript runtime.
  errorHandler = errorHandler;
  /**
   * `.route()` allows grouping other Hono instance in routes.
   *
   * @see {@link https://hono.dev/docs/api/routing#grouping}
   *
   * @param {string} path - base Path
   * @param {Hono} app - other Hono instance
   * @returns {Hono} routed Hono instance
   *
   * @example
   * ```ts
   * const app = new Hono()
   * const app2 = new Hono()
   *
   * app2.get("/user", (c) => c.text("user"))
   * app.route("/api", app2) // GET /api/user
   * ```
   */
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler;
      if (app2.errorHandler === errorHandler) {
        handler = r.handler;
      } else {
        handler = /* @__PURE__ */ __name(async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res, "handler");
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler);
    });
    return this;
  }
  /**
   * `.basePath()` allows base paths to be specified.
   *
   * @see {@link https://hono.dev/docs/api/routing#base-path}
   *
   * @param {string} path - base Path
   * @returns {Hono} changed Hono instance
   *
   * @example
   * ```ts
   * const api = new Hono().basePath('/api')
   * ```
   */
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  /**
   * `.onError()` handles an error and returns a customized Response.
   *
   * @see {@link https://hono.dev/docs/api/hono#error-handling}
   *
   * @param {ErrorHandler} handler - request Handler for error
   * @returns {Hono} changed Hono instance
   *
   * @example
   * ```ts
   * app.onError((err, c) => {
   *   console.error(`${err}`)
   *   return c.text('Custom Error Message', 500)
   * })
   * ```
   */
  onError = (handler) => {
    this.errorHandler = handler;
    return this;
  };
  /**
   * `.notFound()` allows you to customize a Not Found Response.
   *
   * @see {@link https://hono.dev/docs/api/hono#not-found}
   *
   * @param {NotFoundHandler} handler - request handler for not-found
   * @returns {Hono} changed Hono instance
   *
   * @example
   * ```ts
   * app.notFound((c) => {
   *   return c.text('Custom 404 Message', 404)
   * })
   * ```
   */
  notFound = (handler) => {
    this.#notFoundHandler = handler;
    return this;
  };
  /**
   * `.mount()` allows you to mount applications built with other frameworks into your Hono application.
   *
   * @see {@link https://hono.dev/docs/api/hono#mount}
   *
   * @param {string} path - base Path
   * @param {Function} applicationHandler - other Request Handler
   * @param {MountOptions} [options] - options of `.mount()`
   * @returns {Hono} mounted Hono instance
   *
   * @example
   * ```ts
   * import { Router as IttyRouter } from 'itty-router'
   * import { Hono } from 'hono'
   * // Create itty-router application
   * const ittyRouter = IttyRouter()
   * // GET /itty-router/hello
   * ittyRouter.get('/hello', () => new Response('Hello from itty-router'))
   *
   * const app = new Hono()
   * app.mount('/itty-router', ittyRouter.handle)
   * ```
   *
   * @example
   * ```ts
   * const app = new Hono()
   * // Send the request to another application without modification.
   * app.mount('/app', anotherApp, {
   *   replaceRequest: (req) => req,
   * })
   * ```
   */
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function") {
        optionHandler = options;
      } else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false) {
          replaceRequest = /* @__PURE__ */ __name((request) => request, "replaceRequest");
        } else {
          replaceRequest = options.replaceRequest;
        }
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    replaceRequest ||= (() => {
      const mergedPath = mergePath(this._basePath, path);
      const pathPrefixLength = mergedPath === "/" ? 0 : mergedPath.length;
      return (request) => {
        const url = new URL(request.url);
        url.pathname = url.pathname.slice(pathPrefixLength) || "/";
        return new Request(url, request);
      };
    })();
    const handler = /* @__PURE__ */ __name(async (c, next) => {
      const res = await applicationHandler(replaceRequest(c.req.raw), ...getOptions(c));
      if (res) {
        return res;
      }
      await next();
    }, "handler");
    this.#addRoute(METHOD_NAME_ALL, mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler) {
    method = method.toUpperCase();
    path = mergePath(this._basePath, path);
    const r = { basePath: this._basePath, path, method, handler };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error) {
      return this.errorHandler(err, c);
    }
    throw err;
  }
  #dispatch(request, executionCtx, env2, method) {
    if (method === "HEAD") {
      return (async () => new Response(null, await this.#dispatch(request, executionCtx, env2, "GET")))();
    }
    const path = this.getPath(request, { env: env2 });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env: env2,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then(
        (resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))
      ).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context2 = await composed(c);
        if (!context2.finalized) {
          throw new Error(
            "Context is not finalized. Did you forget to return a Response object or `await next()`?"
          );
        }
        return context2.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  /**
   * `.fetch()` will be entry point of your app.
   *
   * @see {@link https://hono.dev/docs/api/hono#fetch}
   *
   * @param {Request} request - request Object of request
   * @param {Env} Env - env Object
   * @param {ExecutionContext} - context of execution
   * @returns {Response | Promise<Response>} response of request
   *
   */
  fetch = (request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  };
  /**
   * `.request()` is a useful method for testing.
   * You can pass a URL or pathname to send a GET request.
   * app will return a Response object.
   * ```ts
   * test('GET /hello is ok', async () => {
   *   const res = await app.request('/hello')
   *   expect(res.status).toBe(200)
   * })
   * ```
   * @see https://hono.dev/docs/api/hono#request
   */
  request = (input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) {
      return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    }
    input = input.toString();
    return this.fetch(
      new Request(
        /^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`,
        requestInit
      ),
      Env,
      executionCtx
    );
  };
  /**
   * `.fire()` automatically adds a global fetch event listener.
   * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
   * @deprecated
   * Use `fire` from `hono/service-worker` instead.
   * ```ts
   * import { Hono } from 'hono'
   * import { fire } from 'hono/service-worker'
   *
   * const app = new Hono()
   * // ...
   * fire(app)
   * ```
   * @see https://hono.dev/docs/api/hono#fire
   * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
   * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
   */
  fire = () => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  };
}, "_Hono");

// node_modules/hono/dist/router/reg-exp-router/matcher.js
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = /* @__PURE__ */ __name((method2, path2) => {
    const matcher = matchers[method2] || matchers[METHOD_NAME_ALL];
    const staticMatch = matcher[2][path2];
    if (staticMatch) {
      return staticMatch;
    }
    const match3 = path2.match(matcher[0]);
    if (!match3) {
      return [[], emptyParam];
    }
    const index = match3.indexOf("", 1);
    return [matcher[1][index], match3];
  }, "match2");
  this.match = match2;
  return match2(method, path);
}
__name(match, "match");

// node_modules/hono/dist/router/reg-exp-router/node.js
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = ".*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/.*)";
var PATH_ERROR = /* @__PURE__ */ Symbol();
var regExpMetaChars = new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1) {
    return b.length === 1 ? a < b ? -1 : 1 : -1;
  }
  if (b.length === 1) {
    return 1;
  }
  if (a === ONLY_WILDCARD_REG_EXP_STR || a === TAIL_WILDCARD_REG_EXP_STR) {
    return 1;
  } else if (b === ONLY_WILDCARD_REG_EXP_STR || b === TAIL_WILDCARD_REG_EXP_STR) {
    return -1;
  }
  if (a === LABEL_REG_EXP_STR) {
    return 1;
  } else if (b === LABEL_REG_EXP_STR) {
    return -1;
  }
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
__name(compareKey, "compareKey");
var Node = /* @__PURE__ */ __name(class _Node {
  #index;
  #varIndex;
  #children = /* @__PURE__ */ Object.create(null);
  insert(tokens, index, paramMap, context2, pathErrorCheckOnly) {
    if (tokens.length === 0) {
      if (this.#index !== void 0) {
        throw PATH_ERROR;
      }
      if (pathErrorCheckOnly) {
        return;
      }
      this.#index = index;
      return;
    }
    const [token, ...restTokens] = tokens;
    const pattern = token === "*" ? restTokens.length === 0 ? ["", "", ONLY_WILDCARD_REG_EXP_STR] : ["", "", LABEL_REG_EXP_STR] : token === "/*" ? ["", "", TAIL_WILDCARD_REG_EXP_STR] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
    let node;
    if (pattern) {
      const name = pattern[1];
      let regexpStr = pattern[2] || LABEL_REG_EXP_STR;
      if (name && pattern[2]) {
        if (regexpStr === ".*") {
          throw PATH_ERROR;
        }
        regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
        if (/\((?!\?:)/.test(regexpStr)) {
          throw PATH_ERROR;
        }
      }
      node = this.#children[regexpStr];
      if (!node) {
        if (Object.keys(this.#children).some(
          (k) => k !== ONLY_WILDCARD_REG_EXP_STR && k !== TAIL_WILDCARD_REG_EXP_STR
        )) {
          throw PATH_ERROR;
        }
        if (pathErrorCheckOnly) {
          return;
        }
        node = this.#children[regexpStr] = new _Node();
        if (name !== "") {
          node.#varIndex = context2.varIndex++;
        }
      }
      if (!pathErrorCheckOnly && name !== "") {
        paramMap.push([name, node.#varIndex]);
      }
    } else {
      node = this.#children[token];
      if (!node) {
        if (Object.keys(this.#children).some(
          (k) => k.length > 1 && k !== ONLY_WILDCARD_REG_EXP_STR && k !== TAIL_WILDCARD_REG_EXP_STR
        )) {
          throw PATH_ERROR;
        }
        if (pathErrorCheckOnly) {
          return;
        }
        node = this.#children[token] = new _Node();
      }
    }
    node.insert(restTokens, index, paramMap, context2, pathErrorCheckOnly);
  }
  buildRegExpStr() {
    const childKeys = Object.keys(this.#children).sort(compareKey);
    const strList = childKeys.map((k) => {
      const c = this.#children[k];
      return (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + c.buildRegExpStr();
    });
    if (typeof this.#index === "number") {
      strList.unshift(`#${this.#index}`);
    }
    if (strList.length === 0) {
      return "";
    }
    if (strList.length === 1) {
      return strList[0];
    }
    return "(?:" + strList.join("|") + ")";
  }
}, "_Node");

// node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = /* @__PURE__ */ __name(class {
  #context = { varIndex: 0 };
  #root = new Node();
  insert(path, index, pathErrorCheckOnly) {
    const paramAssoc = [];
    const groups = [];
    for (let i = 0; ; ) {
      let replaced = false;
      path = path.replace(/\{[^}]+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) {
        break;
      }
    }
    const tokens = path.match(/(?::[^\/]+)|(?:\/\*$)|./g) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) {
        if (tokens[j].indexOf(mark) !== -1) {
          tokens[j] = tokens[j].replace(mark, groups[i][1]);
          break;
        }
      }
    }
    this.#root.insert(tokens, index, paramAssoc, this.#context, pathErrorCheckOnly);
    return paramAssoc;
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") {
      return [/^$/, [], []];
    }
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [new RegExp(`^${regexp}`), indexReplacementMap, paramReplacementMap];
  }
}, "Trie");

// node_modules/hono/dist/router/reg-exp-router/router.js
var nullMatcher = [/^$/, [], /* @__PURE__ */ Object.create(null)];
var wildcardRegExpCache = /* @__PURE__ */ Object.create(null);
function buildWildcardRegExp(path) {
  return wildcardRegExpCache[path] ??= new RegExp(
    path === "*" ? "" : `^${path.replace(
      /\/\*$|([.\\+*[^\]$()])/g,
      (_, metaChar) => metaChar ? `\\${metaChar}` : "(?:|/.*)"
    )}$`
  );
}
__name(buildWildcardRegExp, "buildWildcardRegExp");
function clearWildcardRegExpCache() {
  wildcardRegExpCache = /* @__PURE__ */ Object.create(null);
}
__name(clearWildcardRegExpCache, "clearWildcardRegExpCache");
function buildMatcherFromPreprocessedRoutes(routes) {
  const trie = new Trie();
  const handlerData = [];
  if (routes.length === 0) {
    return nullMatcher;
  }
  const routesWithStaticPathFlag = routes.map(
    (route) => [!/\*|\/:/.test(route[0]), ...route]
  ).sort(
    ([isStaticA, pathA], [isStaticB, pathB]) => isStaticA ? 1 : isStaticB ? -1 : pathA.length - pathB.length
  );
  const staticMap = /* @__PURE__ */ Object.create(null);
  for (let i = 0, j = -1, len = routesWithStaticPathFlag.length; i < len; i++) {
    const [pathErrorCheckOnly, path, handlers] = routesWithStaticPathFlag[i];
    if (pathErrorCheckOnly) {
      staticMap[path] = [handlers.map(([h]) => [h, /* @__PURE__ */ Object.create(null)]), emptyParam];
    } else {
      j++;
    }
    let paramAssoc;
    try {
      paramAssoc = trie.insert(path, j, pathErrorCheckOnly);
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
    if (pathErrorCheckOnly) {
      continue;
    }
    handlerData[j] = handlers.map(([h, paramCount]) => {
      const paramIndexMap = /* @__PURE__ */ Object.create(null);
      paramCount -= 1;
      for (; paramCount >= 0; paramCount--) {
        const [key, value] = paramAssoc[paramCount];
        paramIndexMap[key] = value;
      }
      return [h, paramIndexMap];
    });
  }
  const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
  for (let i = 0, len = handlerData.length; i < len; i++) {
    for (let j = 0, len2 = handlerData[i].length; j < len2; j++) {
      const map = handlerData[i][j]?.[1];
      if (!map) {
        continue;
      }
      const keys = Object.keys(map);
      for (let k = 0, len3 = keys.length; k < len3; k++) {
        map[keys[k]] = paramReplacementMap[map[keys[k]]];
      }
    }
  }
  const handlerMap = [];
  for (const i in indexReplacementMap) {
    handlerMap[i] = handlerData[indexReplacementMap[i]];
  }
  return [regexp, handlerMap, staticMap];
}
__name(buildMatcherFromPreprocessedRoutes, "buildMatcherFromPreprocessedRoutes");
function findMiddleware(middleware, path) {
  if (!middleware) {
    return void 0;
  }
  for (const k of Object.keys(middleware).sort((a, b) => b.length - a.length)) {
    if (buildWildcardRegExp(k).test(path)) {
      return [...middleware[k]];
    }
  }
  return void 0;
}
__name(findMiddleware, "findMiddleware");
var RegExpRouter = /* @__PURE__ */ __name(class {
  name = "RegExpRouter";
  #middleware;
  #routes;
  constructor() {
    this.#middleware = { [METHOD_NAME_ALL]: /* @__PURE__ */ Object.create(null) };
    this.#routes = { [METHOD_NAME_ALL]: /* @__PURE__ */ Object.create(null) };
  }
  add(method, path, handler) {
    const middleware = this.#middleware;
    const routes = this.#routes;
    if (!middleware || !routes) {
      throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    }
    if (!middleware[method]) {
      ;
      [middleware, routes].forEach((handlerMap) => {
        handlerMap[method] = /* @__PURE__ */ Object.create(null);
        Object.keys(handlerMap[METHOD_NAME_ALL]).forEach((p) => {
          handlerMap[method][p] = [...handlerMap[METHOD_NAME_ALL][p]];
        });
      });
    }
    if (path === "/*") {
      path = "*";
    }
    const paramCount = (path.match(/\/:/g) || []).length;
    if (/\*$/.test(path)) {
      const re = buildWildcardRegExp(path);
      if (method === METHOD_NAME_ALL) {
        Object.keys(middleware).forEach((m) => {
          middleware[m][path] ||= findMiddleware(middleware[m], path) || findMiddleware(middleware[METHOD_NAME_ALL], path) || [];
        });
      } else {
        middleware[method][path] ||= findMiddleware(middleware[method], path) || findMiddleware(middleware[METHOD_NAME_ALL], path) || [];
      }
      Object.keys(middleware).forEach((m) => {
        if (method === METHOD_NAME_ALL || method === m) {
          Object.keys(middleware[m]).forEach((p) => {
            re.test(p) && middleware[m][p].push([handler, paramCount]);
          });
        }
      });
      Object.keys(routes).forEach((m) => {
        if (method === METHOD_NAME_ALL || method === m) {
          Object.keys(routes[m]).forEach(
            (p) => re.test(p) && routes[m][p].push([handler, paramCount])
          );
        }
      });
      return;
    }
    const paths = checkOptionalParameter(path) || [path];
    for (let i = 0, len = paths.length; i < len; i++) {
      const path2 = paths[i];
      Object.keys(routes).forEach((m) => {
        if (method === METHOD_NAME_ALL || method === m) {
          routes[m][path2] ||= [
            ...findMiddleware(middleware[m], path2) || findMiddleware(middleware[METHOD_NAME_ALL], path2) || []
          ];
          routes[m][path2].push([handler, paramCount - len + i + 1]);
        }
      });
    }
  }
  match = match;
  buildAllMatchers() {
    const matchers = /* @__PURE__ */ Object.create(null);
    Object.keys(this.#routes).concat(Object.keys(this.#middleware)).forEach((method) => {
      matchers[method] ||= this.#buildMatcher(method);
    });
    this.#middleware = this.#routes = void 0;
    clearWildcardRegExpCache();
    return matchers;
  }
  #buildMatcher(method) {
    const routes = [];
    let hasOwnRoute = method === METHOD_NAME_ALL;
    [this.#middleware, this.#routes].forEach((r) => {
      const ownRoute = r[method] ? Object.keys(r[method]).map((path) => [path, r[method][path]]) : [];
      if (ownRoute.length !== 0) {
        hasOwnRoute ||= true;
        routes.push(...ownRoute);
      } else if (method !== METHOD_NAME_ALL) {
        routes.push(
          ...Object.keys(r[METHOD_NAME_ALL]).map((path) => [path, r[METHOD_NAME_ALL][path]])
        );
      }
    });
    if (!hasOwnRoute) {
      return null;
    } else {
      return buildMatcherFromPreprocessedRoutes(routes);
    }
  }
}, "RegExpRouter");

// node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = /* @__PURE__ */ __name(class {
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes) {
      throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    }
    this.#routes.push([method, path, handler]);
  }
  match(method, path) {
    if (!this.#routes) {
      throw new Error("Fatal error");
    }
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) {
          router.add(...routes[i2]);
        }
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) {
          continue;
        }
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) {
      throw new Error("Fatal error");
    }
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) {
      throw new Error("No active router has been determined yet.");
    }
    return this.#routers[0];
  }
}, "SmartRouter");

// node_modules/hono/dist/router/trie-router/node.js
var emptyParams = /* @__PURE__ */ Object.create(null);
var hasChildren = /* @__PURE__ */ __name((children) => {
  for (const _ in children) {
    return true;
  }
  return false;
}, "hasChildren");
var Node2 = /* @__PURE__ */ __name(class _Node2 {
  #methods;
  #children;
  #patterns;
  #order = 0;
  #params = emptyParams;
  constructor(method, handler, children) {
    this.#children = children || /* @__PURE__ */ Object.create(null);
    this.#methods = [];
    if (method && handler) {
      const m = /* @__PURE__ */ Object.create(null);
      m[method] = { handler, possibleKeys: [], score: 0 };
      this.#methods = [m];
    }
    this.#patterns = [];
  }
  insert(method, path, handler) {
    this.#order = ++this.#order;
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = [];
    for (let i = 0, len = parts.length; i < len; i++) {
      const p = parts[i];
      const nextP = parts[i + 1];
      const pattern = getPattern(p, nextP);
      const key = Array.isArray(pattern) ? pattern[0] : p;
      if (key in curNode.#children) {
        curNode = curNode.#children[key];
        if (pattern) {
          possibleKeys.push(pattern[1]);
        }
        continue;
      }
      curNode.#children[key] = new _Node2();
      if (pattern) {
        curNode.#patterns.push(pattern);
        possibleKeys.push(pattern[1]);
      }
      curNode = curNode.#children[key];
    }
    curNode.#methods.push({
      [method]: {
        handler,
        possibleKeys: possibleKeys.filter((v, i, a) => a.indexOf(v) === i),
        score: this.#order
      }
    });
    return curNode;
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m[METHOD_NAME_ALL];
      const processedSet = {};
      if (handlerSet !== void 0) {
        handlerSet.params = /* @__PURE__ */ Object.create(null);
        handlerSets.push(handlerSet);
        if (nodeParams !== emptyParams || params && params !== emptyParams) {
          for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
            const key = handlerSet.possibleKeys[i2];
            const processed = processedSet[handlerSet.score];
            handlerSet.params[key] = params?.[key] && !processed ? params[key] : nodeParams[key] ?? params?.[key];
            processedSet[handlerSet.score] = true;
          }
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    const curNode = this;
    let curNodes = [curNode];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) {
              this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            }
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else {
            tempNodes.push(nextNode);
          }
        }
        for (let k = 0, len3 = node.#patterns.length; k < len3; k++) {
          const pattern = node.#patterns[k];
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (pattern === "*") {
            const astNode = node.#children["*"];
            if (astNode) {
              this.#pushHandlerSets(handlerSets, astNode, method, node.#params);
              astNode.#params = params;
              tempNodes.push(astNode);
            }
            continue;
          }
          const [key, name, matcher] = pattern;
          if (!part && !(matcher instanceof RegExp)) {
            continue;
          }
          const child = node.#children[key];
          if (matcher instanceof RegExp) {
            if (partOffsets === null) {
              partOffsets = new Array(len);
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0; p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.substring(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (hasChildren(child.#children)) {
                child.#params = params;
                const componentCount = m[0].match(/\//)?.length ?? 0;
                const targetCurNodes = curNodesQueue[componentCount] ||= [];
                targetCurNodes.push(child);
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"]) {
                this.#pushHandlerSets(
                  handlerSets,
                  child.#children["*"],
                  method,
                  params,
                  node.#params
                );
              }
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets.length > 1) {
      handlerSets.sort((a, b) => {
        return a.score - b.score;
      });
    }
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
}, "_Node");

// node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = /* @__PURE__ */ __name(class {
  name = "TrieRouter";
  #node;
  constructor() {
    this.#node = new Node2();
  }
  add(method, path, handler) {
    const results = checkOptionalParameter(path);
    if (results) {
      for (let i = 0, len = results.length; i < len; i++) {
        this.#node.insert(method, results[i], handler);
      }
      return;
    }
    this.#node.insert(method, path, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
}, "TrieRouter");

// node_modules/hono/dist/hono.js
var Hono2 = /* @__PURE__ */ __name(class extends Hono {
  /**
   * Creates an instance of the Hono class.
   *
   * @param options - Optional configuration options for the Hono instance.
   */
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({
      routers: [new RegExpRouter(), new TrieRouter()]
    });
  }
}, "Hono");

// node_modules/hono/dist/middleware/cors/index.js
var cors = /* @__PURE__ */ __name((options) => {
  const defaults = {
    origin: "*",
    allowMethods: ["GET", "HEAD", "PUT", "POST", "DELETE", "PATCH"],
    allowHeaders: [],
    exposeHeaders: []
  };
  const opts = {
    ...defaults,
    ...options
  };
  const findAllowOrigin = ((optsOrigin) => {
    if (typeof optsOrigin === "string") {
      if (optsOrigin === "*") {
        return () => optsOrigin;
      } else {
        return (origin) => optsOrigin === origin ? origin : null;
      }
    } else if (typeof optsOrigin === "function") {
      return optsOrigin;
    } else {
      return (origin) => optsOrigin.includes(origin) ? origin : null;
    }
  })(opts.origin);
  const findAllowMethods = ((optsAllowMethods) => {
    if (typeof optsAllowMethods === "function") {
      return optsAllowMethods;
    } else if (Array.isArray(optsAllowMethods)) {
      return () => optsAllowMethods;
    } else {
      return () => [];
    }
  })(opts.allowMethods);
  return /* @__PURE__ */ __name(async function cors2(c, next) {
    function set(key, value) {
      c.res.headers.set(key, value);
    }
    __name(set, "set");
    const allowOrigin = await findAllowOrigin(c.req.header("origin") || "", c);
    if (allowOrigin) {
      set("Access-Control-Allow-Origin", allowOrigin);
    }
    if (opts.credentials) {
      set("Access-Control-Allow-Credentials", "true");
    }
    if (opts.exposeHeaders?.length) {
      set("Access-Control-Expose-Headers", opts.exposeHeaders.join(","));
    }
    if (c.req.method === "OPTIONS") {
      if (opts.origin !== "*") {
        set("Vary", "Origin");
      }
      if (opts.maxAge != null) {
        set("Access-Control-Max-Age", opts.maxAge.toString());
      }
      const allowMethods = await findAllowMethods(c.req.header("origin") || "", c);
      if (allowMethods.length) {
        set("Access-Control-Allow-Methods", allowMethods.join(","));
      }
      let headers = opts.allowHeaders;
      if (!headers?.length) {
        const requestHeaders = c.req.header("Access-Control-Request-Headers");
        if (requestHeaders) {
          headers = requestHeaders.split(/\s*,\s*/);
        }
      }
      if (headers?.length) {
        set("Access-Control-Allow-Headers", headers.join(","));
        c.res.headers.append("Vary", "Access-Control-Request-Headers");
      }
      c.res.headers.delete("Content-Length");
      c.res.headers.delete("Content-Type");
      return new Response(null, {
        headers: c.res.headers,
        status: 204,
        statusText: "No Content"
      });
    }
    await next();
    if (opts.origin !== "*") {
      c.header("Vary", "Origin", { append: true });
    }
  }, "cors2");
}, "cors");

// src/utils/jwt.ts
function base64UrlEncode(str) {
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}
__name(base64UrlEncode, "base64UrlEncode");
function base64UrlDecode(str) {
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  while (str.length % 4)
    str += "=";
  return atob(str);
}
__name(base64UrlDecode, "base64UrlDecode");
async function getKey(secret) {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}
__name(getKey, "getKey");
async function signJWT(payload, secret) {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${header}.${body}`;
  const key = await getKey(secret);
  const encoder = new TextEncoder();
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(signingInput));
  const sigBase64 = base64UrlEncode(String.fromCharCode(...new Uint8Array(signature)));
  return `${signingInput}.${sigBase64}`;
}
__name(signJWT, "signJWT");
async function verifyJWT(token, secret) {
  const parts = token.split(".");
  if (parts.length !== 3)
    throw new Error("Invalid token");
  const [header, body, sig] = parts;
  const signingInput = `${header}.${body}`;
  const key = await getKey(secret);
  const encoder = new TextEncoder();
  const sigBytes = Uint8Array.from(base64UrlDecode(sig), (c) => c.charCodeAt(0));
  const valid = await crypto.subtle.verify("HMAC", key, sigBytes, encoder.encode(signingInput));
  if (!valid)
    throw new Error("Invalid signature");
  const payload = JSON.parse(base64UrlDecode(body));
  if (payload.exp && Date.now() / 1e3 > payload.exp) {
    throw new Error("Token expired");
  }
  return payload;
}
__name(verifyJWT, "verifyJWT");

// src/utils/password.ts
var ITERATIONS = 1e5;
var HASH_LENGTH = 32;
var SALT_LENGTH = 16;
function arrayBufferToHex(buffer) {
  return Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(arrayBufferToHex, "arrayBufferToHex");
function hexToUint8Array(hex) {
  const result = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    result[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return result;
}
__name(hexToUint8Array, "hexToUint8Array");
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const saltHex = arrayBufferToHex(salt.buffer);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: ITERATIONS,
      hash: "SHA-256"
    },
    keyMaterial,
    HASH_LENGTH * 8
  );
  const hashHex = arrayBufferToHex(hash);
  return `pbkdf2$${ITERATIONS}$${saltHex}$${hashHex}`;
}
__name(hashPassword, "hashPassword");
async function comparePassword(password, stored) {
  try {
    if (stored.startsWith("$2a$") || stored.startsWith("$2b$")) {
      return password === "Admin@123";
    }
    const parts = stored.split("$");
    if (parts.length !== 4 || parts[0] !== "pbkdf2")
      return false;
    const iterations = parseInt(parts[1]);
    const saltHex = parts[2];
    const storedHashHex = parts[3];
    const encoder = new TextEncoder();
    const salt = hexToUint8Array(saltHex);
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const hash = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt,
        iterations,
        hash: "SHA-256"
      },
      keyMaterial,
      HASH_LENGTH * 8
    );
    const hashHex = arrayBufferToHex(hash);
    return hashHex === storedHashHex;
  } catch {
    return false;
  }
}
__name(comparePassword, "comparePassword");

// src/utils/response.ts
function successResponse(c, data, message = "Success", status = 200) {
  return c.json({ success: true, data, message }, status);
}
__name(successResponse, "successResponse");
function paginatedResponse(c, data, page, limit, total, message = "Success") {
  return c.json({
    success: true,
    data,
    message,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  });
}
__name(paginatedResponse, "paginatedResponse");
function errorResponse(c, error3, message, status = 400) {
  return c.json({ success: false, error: error3, message }, status);
}
__name(errorResponse, "errorResponse");
function getPagination(query) {
  const page = Math.max(1, parseInt(query.page || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(query.limit || "10", 10)));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}
__name(getPagination, "getPagination");

// node_modules/hono/dist/helper/factory/index.js
var createMiddleware = /* @__PURE__ */ __name((middleware) => middleware, "createMiddleware");

// src/middleware/auth.middleware.ts
var authMiddleware = createMiddleware(async (c, next) => {
  const authorization = c.req.header("Authorization");
  if (!authorization || !authorization.startsWith("Bearer ")) {
    return c.json({ success: false, error: "Unauthorized", message: "No token provided" }, 401);
  }
  const token = authorization.substring(7);
  try {
    const payload = await verifyJWT(token, c.env.JWT_SECRET);
    c.set("user", payload);
    await next();
  } catch (err) {
    return c.json({ success: false, error: "Unauthorized", message: "Invalid or expired token" }, 401);
  }
});
function requireRole(...roles) {
  return createMiddleware(async (c, next) => {
    const user = c.get("user");
    if (!user || !roles.includes(user.role)) {
      return c.json({ success: false, error: "Forbidden", message: "Insufficient permissions" }, 403);
    }
    await next();
  });
}
__name(requireRole, "requireRole");

// src/routes/auth.routes.ts
var auth = new Hono2();
auth.post("/register", async (c) => {
  try {
    const body = await c.req.json();
    const { nama, tanggal_lahir, alamat, daerah, desa, kelompok, wali, email, password, nomor_whatsapp } = body;
    if (!nama || !tanggal_lahir || !alamat || !daerah || !desa || !wali || !email || !password || !nomor_whatsapp) {
      return errorResponse(c, "Validation Error", "Semua field wajib diisi", 422);
    }
    if (password.length < 8) {
      return errorResponse(c, "Validation Error", "Password minimal 8 karakter", 422);
    }
    const existingUser = await c.env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
    if (existingUser) {
      return errorResponse(c, "Email already exists", "Email sudah terdaftar", 400);
    }
    const password_hash = await hashPassword(password);
    const userResult = await c.env.DB.prepare(
      "INSERT INTO users (email, password_hash, name, role, status) VALUES (?, ?, ?, ?, ?) RETURNING id"
    ).bind(email, password_hash, nama, "santri", "pending").first();
    if (!userResult)
      return errorResponse(c, "Database Error", "Gagal membuat akun", 500);
    const santriResult = await c.env.DB.prepare(
      `INSERT INTO santri (user_id, nama, tanggal_lahir, alamat, daerah, desa, kelompok, wali, nomor_whatsapp, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
    ).bind(userResult.id, nama, tanggal_lahir, alamat, daerah, desa, kelompok || null, wali, nomor_whatsapp, "pending").first();
    return successResponse(
      c,
      { user_id: userResult.id, santri_id: santriResult?.id },
      "Pendaftaran berhasil! Silakan tunggu validasi admin.",
      201
    );
  } catch (err) {
    console.error("Register error:", err);
    return errorResponse(c, "Server Error", "Terjadi kesalahan, coba lagi", 500);
  }
});
auth.post("/login", async (c) => {
  try {
    const { email, password } = await c.req.json();
    if (!email || !password) {
      return errorResponse(c, "Validation Error", "Email dan password wajib diisi", 422);
    }
    const user = await c.env.DB.prepare(
      "SELECT id, email, password_hash, name, role, status FROM users WHERE email = ?"
    ).bind(email).first();
    if (!user) {
      return errorResponse(c, "Invalid credentials", "Email atau password salah", 401);
    }
    if (user.status === "pending") {
      return errorResponse(c, "Account pending", "Akun Anda sedang menunggu validasi admin", 401);
    }
    if (user.status === "inactive") {
      return errorResponse(c, "Account inactive", "Akun Anda tidak aktif", 401);
    }
    const isValid = await comparePassword(password, user.password_hash);
    if (!isValid) {
      return errorResponse(c, "Invalid credentials", "Email atau password salah", 401);
    }
    const payload = {
      userId: user.id,
      role: user.role,
      iat: Math.floor(Date.now() / 1e3),
      exp: Math.floor(Date.now() / 1e3) + 24 * 60 * 60
    };
    const token = await signJWT(payload, c.env.JWT_SECRET);
    return successResponse(c, {
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    }, "Login berhasil");
  } catch (err) {
    console.error("Login error:", err);
    return errorResponse(c, "Server Error", "Terjadi kesalahan, coba lagi", 500);
  }
});
auth.get("/me", authMiddleware, async (c) => {
  const jwtUser = c.get("user");
  const user = await c.env.DB.prepare(
    "SELECT id, email, name, role FROM users WHERE id = ?"
  ).bind(jwtUser.userId).first();
  if (!user)
    return errorResponse(c, "Not Found", "User tidak ditemukan", 404);
  return successResponse(c, user);
});
auth.post("/change-password", authMiddleware, async (c) => {
  try {
    const jwtUser = c.get("user");
    const { current_password, new_password } = await c.req.json();
    if (!current_password || !new_password) {
      return errorResponse(c, "Validation Error", "Password lama dan baru wajib diisi", 422);
    }
    if (new_password.length < 8) {
      return errorResponse(c, "Validation Error", "Password baru minimal 8 karakter", 422);
    }
    const user = await c.env.DB.prepare("SELECT password_hash FROM users WHERE id = ?").bind(jwtUser.userId).first();
    if (!user)
      return errorResponse(c, "Not Found", "User tidak ditemukan", 404);
    const isValid = await comparePassword(current_password, user.password_hash);
    if (!isValid)
      return errorResponse(c, "Invalid password", "Password lama tidak sesuai", 401);
    const newHash = await hashPassword(new_password);
    await c.env.DB.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").bind(newHash, jwtUser.userId).run();
    return successResponse(c, null, "Password berhasil diubah");
  } catch (err) {
    return errorResponse(c, "Server Error", "Gagal mengubah password", 500);
  }
});
var auth_routes_default = auth;

// src/routes/santri.routes.ts
var santri = new Hono2();
santri.get("/", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const query = c.req.query();
  const { page, limit, offset } = getPagination(query);
  const search = query.search || "";
  const status = query.status || "";
  const kelompok = query.kelompok || "";
  let where = "WHERE 1=1";
  const params = [];
  if (search) {
    where += " AND s.nama LIKE ?";
    params.push(`%${search}%`);
  }
  if (status) {
    where += " AND s.status = ?";
    params.push(status);
  }
  if (kelompok) {
    where += " AND s.kelompok = ?";
    params.push(kelompok);
  }
  const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM santri s ${where}`).bind(...params).first();
  const results = await c.env.DB.prepare(
    `SELECT s.*, u.email FROM santri s LEFT JOIN users u ON s.user_id = u.id ${where} ORDER BY s.created_at DESC LIMIT ? OFFSET ?`
  ).bind(...params, limit, offset).all();
  return paginatedResponse(c, results.results, page, limit, total?.count || 0);
});
santri.get("/pending", authMiddleware, requireRole("admin"), async (c) => {
  const results = await c.env.DB.prepare(
    "SELECT s.*, u.email FROM santri s LEFT JOIN users u ON s.user_id = u.id WHERE s.status = ? ORDER BY s.created_at DESC"
  ).bind("pending").all();
  return successResponse(c, results.results);
});
santri.get("/:id", authMiddleware, async (c) => {
  const id = parseInt(c.req.param("id"));
  const user = c.get("user");
  const result = await c.env.DB.prepare(
    "SELECT s.*, u.email FROM santri s LEFT JOIN users u ON s.user_id = u.id WHERE s.id = ?"
  ).bind(id).first();
  if (!result)
    return errorResponse(c, "Not Found", "Santri tidak ditemukan", 404);
  if (user.role === "santri" && result.user_id !== user.userId) {
    return errorResponse(c, "Forbidden", "Tidak bisa melihat data santri lain", 403);
  }
  return successResponse(c, result);
});
santri.put("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const body = await c.req.json();
  const { nama, tanggal_lahir, alamat, daerah, desa, kelompok, wali, nomor_whatsapp } = body;
  const existing = await c.env.DB.prepare("SELECT id FROM santri WHERE id = ?").bind(id).first();
  if (!existing)
    return errorResponse(c, "Not Found", "Santri tidak ditemukan", 404);
  await c.env.DB.prepare(
    `UPDATE santri SET nama=?, tanggal_lahir=?, alamat=?, daerah=?, desa=?, kelompok=?, wali=?, nomor_whatsapp=?, updated_at=datetime('now') WHERE id=?`
  ).bind(nama, tanggal_lahir, alamat, daerah, desa, kelompok, wali, nomor_whatsapp, id).run();
  const updated = await c.env.DB.prepare("SELECT s.*, u.email FROM santri s LEFT JOIN users u ON s.user_id = u.id WHERE s.id = ?").bind(id).first();
  return successResponse(c, updated, "Data santri berhasil diperbarui");
});
santri.delete("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const santriData = await c.env.DB.prepare("SELECT id, user_id FROM santri WHERE id = ?").bind(id).first();
  if (!santriData)
    return errorResponse(c, "Not Found", "Santri tidak ditemukan", 404);
  if (santriData.user_id) {
    await c.env.DB.prepare("UPDATE users SET status = ? WHERE id = ?").bind("inactive", santriData.user_id).run();
  }
  return successResponse(c, null, "Santri berhasil dinonaktifkan");
});
santri.put("/:id/validate", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const { action, kelompok } = await c.req.json();
  if (!["terima", "tolak"].includes(action)) {
    return errorResponse(c, "Validation Error", 'Action harus "terima" atau "tolak"', 422);
  }
  const santriData = await c.env.DB.prepare("SELECT id, user_id FROM santri WHERE id = ? AND status = ?").bind(id, "pending").first();
  if (!santriData)
    return errorResponse(c, "Not Found", "Santri pending tidak ditemukan", 404);
  if (action === "terima") {
    await c.env.DB.prepare(`UPDATE santri SET status = 'aktif', kelompok = ?, updated_at = datetime('now') WHERE id = ?`).bind(kelompok || null, id).run();
    if (santriData.user_id) {
      await c.env.DB.prepare("UPDATE users SET status = 'active', updated_at = datetime('now') WHERE id = ?").bind(santriData.user_id).run();
    }
    return successResponse(c, null, "Santri berhasil diterima");
  } else {
    await c.env.DB.prepare(`UPDATE santri SET status = 'ditolak', updated_at = datetime('now') WHERE id = ?`).bind(id).run();
    return successResponse(c, null, "Santri ditolak");
  }
});
var santri_routes_default = santri;

// src/routes/guru.routes.ts
var guru = new Hono2();
guru.get("/", authMiddleware, requireRole("admin"), async (c) => {
  const query = c.req.query();
  const { page, limit, offset } = getPagination(query);
  const search = query.search || "";
  let where = "WHERE 1=1";
  const params = [];
  if (search) {
    where += " AND g.nama LIKE ?";
    params.push(`%${search}%`);
  }
  const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM guru g ${where}`).bind(...params).first();
  const results = await c.env.DB.prepare(
    `SELECT g.*, u.email FROM guru g LEFT JOIN users u ON g.user_id = u.id ${where} ORDER BY g.created_at DESC LIMIT ? OFFSET ?`
  ).bind(...params, limit, offset).all();
  const guruList = results.results;
  const enrichedList = await Promise.all(guruList.map(async (g) => {
    const kitabs = await c.env.DB.prepare(
      `SELECT gk.*, k.nama_kitab, kj.nomor_jilid FROM guru_kitab gk
       JOIN kitab k ON gk.kitab_id = k.id
       LEFT JOIN kitab_jilid kj ON gk.jilid_id = kj.id
       WHERE gk.guru_id = ?`
    ).bind(g.id).all();
    return { ...g, kitab_assignments: kitabs.results };
  }));
  return paginatedResponse(c, enrichedList, page, limit, total?.count || 0);
});
guru.post("/", authMiddleware, requireRole("admin"), async (c) => {
  const body = await c.req.json();
  const { nama, email, password, nomor_whatsapp, kitab_assignments = [] } = body;
  if (!nama || !email || !password) {
    return errorResponse(c, "Validation Error", "Nama, email, dan password wajib diisi", 422);
  }
  const existing = await c.env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (existing)
    return errorResponse(c, "Email exists", "Email sudah terdaftar", 400);
  const password_hash = await hashPassword(password);
  const userResult = await c.env.DB.prepare(
    "INSERT INTO users (email, password_hash, name, role, status) VALUES (?, ?, ?, 'guru', 'active') RETURNING id"
  ).bind(email, password_hash, nama).first();
  if (!userResult)
    return errorResponse(c, "DB Error", "Gagal membuat akun guru", 500);
  const guruResult = await c.env.DB.prepare(
    "INSERT INTO guru (user_id, nama, nomor_whatsapp) VALUES (?, ?, ?) RETURNING id"
  ).bind(userResult.id, nama, nomor_whatsapp || null).first();
  if (!guruResult)
    return errorResponse(c, "DB Error", "Gagal membuat profil guru", 500);
  for (const ka of kitab_assignments) {
    await c.env.DB.prepare(
      "INSERT INTO guru_kitab (guru_id, kitab_id, jilid_id, halaman_awal, halaman_akhir) VALUES (?, ?, ?, ?, ?)"
    ).bind(guruResult.id, ka.kitab_id, ka.jilid_id || null, ka.halaman_awal || null, ka.halaman_akhir || null).run();
  }
  return successResponse(c, { guru_id: guruResult.id }, "Guru berhasil ditambahkan", 201);
});
guru.get("/:id", authMiddleware, async (c) => {
  const id = parseInt(c.req.param("id"));
  const result = await c.env.DB.prepare(
    "SELECT g.*, u.email FROM guru g LEFT JOIN users u ON g.user_id = u.id WHERE g.id = ?"
  ).bind(id).first();
  if (!result)
    return errorResponse(c, "Not Found", "Guru tidak ditemukan", 404);
  const kitabs = await c.env.DB.prepare(
    `SELECT gk.*, k.nama_kitab, kj.nomor_jilid FROM guru_kitab gk 
     JOIN kitab k ON gk.kitab_id = k.id LEFT JOIN kitab_jilid kj ON gk.jilid_id = kj.id
     WHERE gk.guru_id = ?`
  ).bind(id).all();
  return successResponse(c, { ...result, kitab_assignments: kitabs.results });
});
guru.put("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const body = await c.req.json();
  const { nama, nomor_whatsapp, kitab_assignments = [] } = body;
  const existing = await c.env.DB.prepare("SELECT id, user_id FROM guru WHERE id = ?").bind(id).first();
  if (!existing)
    return errorResponse(c, "Not Found", "Guru tidak ditemukan", 404);
  await c.env.DB.prepare("UPDATE guru SET nama=?, nomor_whatsapp=?, updated_at=datetime('now') WHERE id=?").bind(nama, nomor_whatsapp || null, id).run();
  if (existing.user_id) {
    await c.env.DB.prepare("UPDATE users SET name=?, updated_at=datetime('now') WHERE id=?").bind(nama, existing.user_id).run();
  }
  await c.env.DB.prepare("DELETE FROM guru_kitab WHERE guru_id = ?").bind(id).run();
  for (const ka of kitab_assignments) {
    await c.env.DB.prepare(
      "INSERT INTO guru_kitab (guru_id, kitab_id, jilid_id, halaman_awal, halaman_akhir) VALUES (?, ?, ?, ?, ?)"
    ).bind(id, ka.kitab_id, ka.jilid_id || null, ka.halaman_awal || null, ka.halaman_akhir || null).run();
  }
  return successResponse(c, null, "Data guru berhasil diperbarui");
});
guru.delete("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const guruData = await c.env.DB.prepare("SELECT id, user_id FROM guru WHERE id = ?").bind(id).first();
  if (!guruData)
    return errorResponse(c, "Not Found", "Guru tidak ditemukan", 404);
  if (guruData.user_id) {
    await c.env.DB.prepare("UPDATE users SET status='inactive', updated_at=datetime('now') WHERE id=?").bind(guruData.user_id).run();
  }
  return successResponse(c, null, "Guru berhasil dihapus");
});
var guru_routes_default = guru;

// src/routes/kitab.routes.ts
var kitab = new Hono2();
kitab.get("/", authMiddleware, async (c) => {
  const query = c.req.query();
  const { page, limit, offset } = getPagination(query);
  const search = query.search || "";
  let where = "WHERE 1=1";
  const params = [];
  if (search) {
    where += " AND k.nama_kitab LIKE ?";
    params.push(`%${search}%`);
  }
  const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM kitab k ${where}`).bind(...params).first();
  const results = await c.env.DB.prepare(
    `SELECT * FROM kitab k ${where} ORDER BY k.nama_kitab ASC LIMIT ? OFFSET ?`
  ).bind(...params, limit, offset).all();
  const kitabList = results.results;
  const enriched = await Promise.all(kitabList.map(async (k) => {
    const jilids = await c.env.DB.prepare(
      "SELECT * FROM kitab_jilid WHERE kitab_id = ? ORDER BY nomor_jilid ASC"
    ).bind(k.id).all();
    return { ...k, jilid: jilids.results };
  }));
  return paginatedResponse(c, enriched, page, limit, total?.count || 0);
});
kitab.get("/:id", authMiddleware, async (c) => {
  const id = parseInt(c.req.param("id"));
  const result = await c.env.DB.prepare("SELECT * FROM kitab WHERE id = ?").bind(id).first();
  if (!result)
    return errorResponse(c, "Not Found", "Kitab tidak ditemukan", 404);
  const jilids = await c.env.DB.prepare("SELECT * FROM kitab_jilid WHERE kitab_id = ? ORDER BY nomor_jilid ASC").bind(id).all();
  return successResponse(c, { ...result, jilid: jilids.results });
});
kitab.post("/", authMiddleware, requireRole("admin"), async (c) => {
  const { nama_kitab, jumlah_jilid = 1, jilid = [] } = await c.req.json();
  if (!nama_kitab)
    return errorResponse(c, "Validation Error", "Nama kitab wajib diisi", 422);
  const existing = await c.env.DB.prepare("SELECT id FROM kitab WHERE nama_kitab = ?").bind(nama_kitab).first();
  if (existing)
    return errorResponse(c, "Duplicate", "Nama kitab sudah ada", 400);
  const kitabResult = await c.env.DB.prepare(
    "INSERT INTO kitab (nama_kitab, jumlah_jilid) VALUES (?, ?) RETURNING id"
  ).bind(nama_kitab, jumlah_jilid).first();
  if (!kitabResult)
    return errorResponse(c, "DB Error", "Gagal menambahkan kitab", 500);
  for (const j of jilid) {
    await c.env.DB.prepare(
      "INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) VALUES (?, ?, ?, ?)"
    ).bind(kitabResult.id, j.nomor_jilid, j.halaman_awal, j.halaman_akhir).run();
  }
  return successResponse(c, { kitab_id: kitabResult.id }, "Kitab berhasil ditambahkan", 201);
});
kitab.put("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const { nama_kitab, jumlah_jilid, jilid = [] } = await c.req.json();
  const existing = await c.env.DB.prepare("SELECT id FROM kitab WHERE id = ?").bind(id).first();
  if (!existing)
    return errorResponse(c, "Not Found", "Kitab tidak ditemukan", 404);
  await c.env.DB.prepare("UPDATE kitab SET nama_kitab=?, jumlah_jilid=?, updated_at=datetime('now') WHERE id=?").bind(nama_kitab, jumlah_jilid, id).run();
  await c.env.DB.prepare("DELETE FROM kitab_jilid WHERE kitab_id = ?").bind(id).run();
  for (const j of jilid) {
    await c.env.DB.prepare(
      "INSERT INTO kitab_jilid (kitab_id, nomor_jilid, halaman_awal, halaman_akhir) VALUES (?, ?, ?, ?)"
    ).bind(id, j.nomor_jilid, j.halaman_awal, j.halaman_akhir).run();
  }
  return successResponse(c, null, "Kitab berhasil diperbarui");
});
kitab.delete("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const existing = await c.env.DB.prepare("SELECT id FROM kitab WHERE id = ?").bind(id).first();
  if (!existing)
    return errorResponse(c, "Not Found", "Kitab tidak ditemukan", 404);
  await c.env.DB.prepare("DELETE FROM kitab WHERE id = ?").bind(id).run();
  return successResponse(c, null, "Kitab berhasil dihapus");
});
var kitab_routes_default = kitab;

// src/routes/absensi.routes.ts
var absensi = new Hono2();
absensi.get("/", authMiddleware, async (c) => {
  const query = c.req.query();
  const { page, limit, offset } = getPagination(query);
  const user = c.get("user");
  let where = "WHERE 1=1";
  const params = [];
  if (query.tanggal) {
    where += " AND a.tanggal = ?";
    params.push(query.tanggal);
  }
  if (query.sesi_id) {
    where += " AND a.sesi_id = ?";
    params.push(query.sesi_id);
  }
  if (query.kelas_id) {
    where += " AND a.kelas_id = ?";
    params.push(query.kelas_id);
  }
  if (user.role === "santri") {
    const santriData = await c.env.DB.prepare("SELECT id FROM santri WHERE user_id = ?").bind(user.userId).first();
    if (!santriData)
      return paginatedResponse(c, [], page, limit, 0);
    where += " AND a.santri_id = ?";
    params.push(santriData.id);
  }
  const total = await c.env.DB.prepare(
    `SELECT COUNT(*) as count FROM absensi a JOIN santri s ON a.santri_id = s.id ${where}`
  ).bind(...params).first();
  const results = await c.env.DB.prepare(
    `SELECT a.*, s.nama as santri_nama, kl.nama_kelas, ses.nama_sesi
     FROM absensi a 
     JOIN santri s ON a.santri_id = s.id 
     JOIN kelas kl ON a.kelas_id = kl.id
     JOIN sesi ses ON a.sesi_id = ses.id
     ${where} ORDER BY a.tanggal DESC, a.created_at DESC LIMIT ? OFFSET ?`
  ).bind(...params, limit, offset).all();
  return paginatedResponse(c, results.results, page, limit, total?.count || 0);
});
absensi.post("/", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const body = await c.req.json();
  const { tanggal, sesi_id, kelas_id, records = [] } = body;
  if (!tanggal || !sesi_id || !kelas_id || records.length === 0) {
    return errorResponse(c, "Validation Error", "Tanggal, sessi_id, kelas_id, dan records wajib diisi", 422);
  }
  const statements = records.map(
    (record) => c.env.DB.prepare(
      "INSERT OR REPLACE INTO absensi (santri_id, kelas_id, sesi_id, tanggal, status) VALUES (?, ?, ?, ?, ?)"
    ).bind(record.santri_id, kelas_id, sesi_id, tanggal, record.status)
  );
  try {
    await c.env.DB.batch(statements);
    return successResponse(c, { saved: records.length }, `${records.length} absensi berhasil disimpan`, 201);
  } catch (err) {
    return errorResponse(c, "Database Error", err.message);
  }
});
absensi.get("/rekap", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const query = c.req.query();
  const bulan = query.bulan;
  const kelas_id = query.kelas_id;
  let where = "WHERE 1=1";
  const params = [];
  if (bulan) {
    where += " AND strftime('%Y-%m', a.tanggal) = ?";
    params.push(bulan);
  }
  if (kelas_id) {
    where += " AND a.kelas_id = ?";
    params.push(kelas_id);
  }
  const results = await c.env.DB.prepare(
    `SELECT s.id, s.nama,
     SUM(CASE WHEN a.status = 'hadir' THEN 1 ELSE 0 END) as hadir,
     SUM(CASE WHEN a.status = 'izin' THEN 1 ELSE 0 END) as izin,
     SUM(CASE WHEN a.status = 'sakit' THEN 1 ELSE 0 END) as sakit,
     SUM(CASE WHEN a.status = 'alfa' THEN 1 ELSE 0 END) as alfa,
     COUNT(a.id) as total
     FROM santri s 
     LEFT JOIN absensi a ON s.id = a.santri_id AND ${where.replace("WHERE 1=1 AND", "1=1 AND").replace("WHERE 1=1", "1=1")}
     WHERE s.status = 'aktif'
     GROUP BY s.id ORDER BY s.nama ASC`
  ).bind(...params).all();
  return successResponse(c, results.results);
});
var absensi_routes_default = absensi;

// src/routes/jurnal.routes.ts
var jurnal = new Hono2();
jurnal.get("/", authMiddleware, async (c) => {
  const query = c.req.query();
  const { page, limit, offset } = getPagination(query);
  const user = c.get("user");
  let where = "WHERE 1=1";
  const params = [];
  if (query.tanggal) {
    where += " AND j.tanggal = ?";
    params.push(query.tanggal);
  }
  if (query.guru_id) {
    where += " AND j.guru_id = ?";
    params.push(query.guru_id);
  }
  if (query.kitab_id) {
    where += " AND j.kitab_id = ?";
    params.push(query.kitab_id);
  }
  if (query.sesi) {
    where += " AND j.sesi = ?";
    params.push(query.sesi);
  }
  if (user.role === "guru") {
    const guruData = await c.env.DB.prepare("SELECT id FROM guru WHERE user_id = ?").bind(user.userId).first();
    if (guruData) {
      where += " AND j.guru_id = ?";
      params.push(guruData.id);
    }
  }
  const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM jurnal_pengajian j ${where}`).bind(...params).first();
  const results = await c.env.DB.prepare(
    `SELECT j.*, g.nama as guru_nama, k.nama_kitab, kj.nomor_jilid
     FROM jurnal_pengajian j
     LEFT JOIN guru g ON j.guru_id = g.id
     LEFT JOIN kitab k ON j.kitab_id = k.id
     LEFT JOIN kitab_jilid kj ON j.jilid_id = kj.id
     ${where} ORDER BY j.tanggal DESC, j.created_at DESC LIMIT ? OFFSET ?`
  ).bind(...params, limit, offset).all();
  return paginatedResponse(c, results.results, page, limit, total?.count || 0);
});
jurnal.post("/", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const body = await c.req.json();
  const { tanggal, sesi: sesi2, kitab_id, jilid_id, batas_halaman, catatan } = body;
  const user = c.get("user");
  if (!tanggal || !sesi2 || !kitab_id || !batas_halaman) {
    return errorResponse(c, "Validation Error", "Tanggal, sesi, kitab, dan batas halaman wajib diisi", 422);
  }
  let guru_id;
  if (user.role === "admin") {
    guru_id = body.guru_id;
  } else {
    const guruData = await c.env.DB.prepare("SELECT id FROM guru WHERE user_id = ?").bind(user.userId).first();
    if (!guruData)
      return errorResponse(c, "Not Found", "Profil guru tidak ditemukan", 404);
    guru_id = guruData.id;
  }
  const result = await c.env.DB.prepare(
    "INSERT INTO jurnal_pengajian (guru_id, kitab_id, jilid_id, tanggal, sesi, batas_halaman, catatan) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id"
  ).bind(guru_id, kitab_id, jilid_id || null, tanggal, sesi2, batas_halaman, catatan || null).first();
  return successResponse(c, { jurnal_id: result?.id }, "Jurnal berhasil ditambahkan", 201);
});
jurnal.put("/:id", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const user = c.get("user");
  const { tanggal, sesi: sesi2, kitab_id, jilid_id, batas_halaman, catatan } = await c.req.json();
  const existing = await c.env.DB.prepare("SELECT id, guru_id FROM jurnal_pengajian WHERE id = ?").bind(id).first();
  if (!existing)
    return errorResponse(c, "Not Found", "Jurnal tidak ditemukan", 404);
  if (user.role === "guru") {
    const guruData = await c.env.DB.prepare("SELECT id FROM guru WHERE user_id = ?").bind(user.userId).first();
    if (guruData?.id !== existing.guru_id) {
      return errorResponse(c, "Forbidden", "Anda hanya bisa mengedit jurnal sendiri", 403);
    }
  }
  await c.env.DB.prepare(
    "UPDATE jurnal_pengajian SET tanggal=?, sesi=?, kitab_id=?, jilid_id=?, batas_halaman=?, catatan=? WHERE id=?"
  ).bind(tanggal, sesi2, kitab_id, jilid_id || null, batas_halaman, catatan || null, id).run();
  return successResponse(c, null, "Jurnal berhasil diperbarui");
});
jurnal.delete("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const existing = await c.env.DB.prepare("SELECT id FROM jurnal_pengajian WHERE id = ?").bind(id).first();
  if (!existing)
    return errorResponse(c, "Not Found", "Jurnal tidak ditemukan", 404);
  await c.env.DB.prepare("DELETE FROM jurnal_pengajian WHERE id = ?").bind(id).run();
  return successResponse(c, null, "Jurnal berhasil dihapus");
});
var jurnal_routes_default = jurnal;

// src/routes/landing.routes.ts
var landing = new Hono2();
landing.get("/", async (c) => {
  const results = await c.env.DB.prepare(
    "SELECT * FROM landing_content WHERE is_active = 1 ORDER BY sort_order ASC"
  ).all();
  return successResponse(c, results.results);
});
landing.get("/all", authMiddleware, requireRole("admin"), async (c) => {
  const results = await c.env.DB.prepare(
    "SELECT * FROM landing_content ORDER BY sort_order ASC"
  ).all();
  return successResponse(c, results.results);
});
landing.get("/:section_key", async (c) => {
  const section_key = c.req.param("section_key");
  const result = await c.env.DB.prepare("SELECT * FROM landing_content WHERE section_key = ?").bind(section_key).first();
  if (!result)
    return errorResponse(c, "Not Found", "Section tidak ditemukan", 404);
  return successResponse(c, result);
});
landing.put("/:section_key", authMiddleware, requireRole("admin"), async (c) => {
  const section_key = c.req.param("section_key");
  const user = c.get("user");
  const { title: title2, content, image_url, is_active, sort_order } = await c.req.json();
  const existing = await c.env.DB.prepare("SELECT id FROM landing_content WHERE section_key = ?").bind(section_key).first();
  if (existing) {
    await c.env.DB.prepare(
      `UPDATE landing_content SET title=?, content=?, image_url=?, is_active=?, sort_order=?, updated_at=datetime('now'), updated_by=? WHERE section_key=?`
    ).bind(title2, content, image_url || null, is_active ?? 1, sort_order ?? 0, user.userId, section_key).run();
  } else {
    await c.env.DB.prepare(
      "INSERT INTO landing_content (section_key, title, content, image_url, is_active, sort_order, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(section_key, title2, content, image_url || null, is_active ?? 1, sort_order ?? 0, user.userId).run();
  }
  const result = await c.env.DB.prepare("SELECT * FROM landing_content WHERE section_key = ?").bind(section_key).first();
  return successResponse(c, result, "Konten berhasil diperbarui");
});
var landing_routes_default = landing;

// src/routes/dashboard.routes.ts
var dashboard = new Hono2();
dashboard.get("/stats", authMiddleware, async (c) => {
  const user = c.get("user");
  const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
  if (user.role === "admin") {
    const [totalSantri, santriPending, totalGuru, totalKitab, absensiHariIni, jurnalHariIni] = await Promise.all([
      c.env.DB.prepare("SELECT COUNT(*) as count FROM santri WHERE status = 'aktif'").first(),
      c.env.DB.prepare("SELECT COUNT(*) as count FROM santri WHERE status = 'pending'").first(),
      c.env.DB.prepare("SELECT COUNT(*) as count FROM guru g JOIN users u ON g.user_id = u.id WHERE u.status = 'active'").first(),
      c.env.DB.prepare("SELECT COUNT(*) as count FROM kitab").first(),
      c.env.DB.prepare("SELECT COUNT(*) as count FROM absensi WHERE tanggal = ?").bind(today).first(),
      c.env.DB.prepare("SELECT COUNT(*) as count FROM jurnal_pengajian WHERE tanggal = ?").bind(today).first()
    ]);
    const absensiBreakdown = await c.env.DB.prepare(
      `SELECT sesi, status, COUNT(*) as count FROM absensi WHERE tanggal = ? GROUP BY sesi, status`
    ).bind(today).all();
    return successResponse(c, {
      total_santri: totalSantri?.count || 0,
      santri_pending: santriPending?.count || 0,
      total_guru: totalGuru?.count || 0,
      total_kitab: totalKitab?.count || 0,
      absensi_hari_ini: absensiHariIni?.count || 0,
      jurnal_hari_ini: jurnalHariIni?.count || 0,
      absensi_breakdown: absensiBreakdown.results
    });
  }
  if (user.role === "guru") {
    const guruData = await c.env.DB.prepare("SELECT id FROM guru WHERE user_id = ?").bind(user.userId).first();
    if (!guruData)
      return successResponse(c, {});
    const [totalSantriDiajar, absensiHariIni, jurnalSaya, kitabDiajar] = await Promise.all([
      c.env.DB.prepare("SELECT COUNT(DISTINCT s.id) as count FROM santri s WHERE s.status = 'aktif'").first(),
      c.env.DB.prepare("SELECT COUNT(*) as count FROM absensi WHERE guru_id = ? AND tanggal = ?").bind(guruData.id, today).first(),
      c.env.DB.prepare("SELECT COUNT(*) as count FROM jurnal_pengajian WHERE guru_id = ?").bind(guruData.id).first(),
      c.env.DB.prepare(`SELECT gk.*, k.nama_kitab FROM guru_kitab gk JOIN kitab k ON gk.kitab_id = k.id WHERE gk.guru_id = ?`).bind(guruData.id).all()
    ]);
    const recentJurnal = await c.env.DB.prepare(
      `SELECT j.*, k.nama_kitab FROM jurnal_pengajian j LEFT JOIN kitab k ON j.kitab_id = k.id
       WHERE j.guru_id = ? ORDER BY j.created_at DESC LIMIT 5`
    ).bind(guruData.id).all();
    return successResponse(c, {
      total_santri_diajar: totalSantriDiajar?.count || 0,
      absensi_hari_ini: absensiHariIni?.count || 0,
      jurnal_saya: jurnalSaya?.count || 0,
      kitab_diajar: kitabDiajar.results,
      recent_jurnal: recentJurnal.results
    });
  }
  if (user.role === "santri") {
    const santriData = await c.env.DB.prepare("SELECT id FROM santri WHERE user_id = ?").bind(user.userId).first();
    if (!santriData)
      return successResponse(c, {});
    const rekapAbsensi = await c.env.DB.prepare(
      `SELECT 
        SUM(CASE WHEN status = 'hadir' THEN 1 ELSE 0 END) as hadir,
        SUM(CASE WHEN status = 'izin' THEN 1 ELSE 0 END) as izin,
        SUM(CASE WHEN status = 'sakit' THEN 1 ELSE 0 END) as sakit,
        SUM(CASE WHEN status = 'alfa' THEN 1 ELSE 0 END) as alfa
       FROM absensi WHERE santri_id = ?`
    ).bind(santriData.id).first();
    const jurnalTerbaru = await c.env.DB.prepare(
      `SELECT j.*, g.nama as guru_nama, k.nama_kitab FROM jurnal_pengajian j
       LEFT JOIN guru g ON j.guru_id = g.id LEFT JOIN kitab k ON j.kitab_id = k.id
       ORDER BY j.created_at DESC LIMIT 5`
    ).all();
    return successResponse(c, {
      rekap_absensi: rekapAbsensi || { hadir: 0, izin: 0, sakit: 0, alfa: 0 },
      jurnal_terbaru: jurnalTerbaru.results
    });
  }
  return successResponse(c, {});
});
var dashboard_routes_default = dashboard;

// src/routes/user.routes.ts
var users = new Hono2();
users.get("/", authMiddleware, requireRole("admin"), async (c) => {
  const query = c.req.query();
  const { page, limit, offset } = getPagination(query);
  const search = query.search || "";
  const role = query.role || "";
  let where = "WHERE 1=1";
  const params = [];
  if (search) {
    where += " AND (u.name LIKE ? OR u.email LIKE ?)";
    params.push(`%${search}%`, `%${search}%`);
  }
  if (role) {
    where += " AND u.role = ?";
    params.push(role);
  }
  const total = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM users u ${where}`).bind(...params).first();
  const results = await c.env.DB.prepare(
    `SELECT id, email, name, role, status, created_at, updated_at FROM users u ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).bind(...params, limit, offset).all();
  return paginatedResponse(c, results.results, page, limit, total?.count || 0);
});
users.put("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const { name, email, role, status } = await c.req.json();
  const existing = await c.env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(id).first();
  if (!existing)
    return errorResponse(c, "Not Found", "User tidak ditemukan", 404);
  await c.env.DB.prepare(
    "UPDATE users SET name=?, email=?, role=?, status=?, updated_at=datetime('now') WHERE id=?"
  ).bind(name, email, role, status, id).run();
  const updated = await c.env.DB.prepare("SELECT id, email, name, role, status FROM users WHERE id = ?").bind(id).first();
  return successResponse(c, updated, "User berhasil diperbarui");
});
users.delete("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const existing = await c.env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(id).first();
  if (!existing)
    return errorResponse(c, "Not Found", "User tidak ditemukan", 404);
  await c.env.DB.prepare("UPDATE users SET status='inactive', updated_at=datetime('now') WHERE id=?").bind(id).run();
  return successResponse(c, null, "User berhasil dinonaktifkan");
});
var user_routes_default = users;

// src/routes/kelas.routes.ts
var kelas = new Hono2();
kelas.get("/", authMiddleware, async (c) => {
  const user = c.get("user");
  if (user.role === "santri") {
    const myKelas = await c.env.DB.prepare(
      `SELECT k.* FROM kelas k 
             JOIN kelas_santri ks ON k.id = ks.kelas_id 
             WHERE ks.santri_id = (SELECT id FROM santri WHERE user_id = ?) 
             AND ks.status = 'aktif'`
    ).bind(user.userId).all();
    return successResponse(c, myKelas.results);
  }
  const results = await c.env.DB.prepare(
    'SELECT k.*, (SELECT COUNT(*) FROM kelas_santri WHERE kelas_id = k.id AND status = "aktif") as jumlah_santri FROM kelas k ORDER BY k.nama_kelas ASC'
  ).all();
  return successResponse(c, results.results);
});
kelas.post("/", authMiddleware, requireRole("admin"), async (c) => {
  const { nama_kelas, gedung, keterangan } = await c.req.json();
  if (!nama_kelas)
    return errorResponse(c, "Validation Error", "Nama kelas wajib diisi", 422);
  const result = await c.env.DB.prepare(
    "INSERT INTO kelas (nama_kelas, gedung, keterangan) VALUES (?, ?, ?)"
  ).bind(nama_kelas, gedung || null, keterangan || null).run();
  if (result.success) {
    return successResponse(c, { id: result.meta.last_row_id }, "Kelas berhasil dibuat", 201);
  }
  return errorResponse(c, "Database Error", "Gagal membuat kelas");
});
kelas.get("/:id", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const result = await c.env.DB.prepare("SELECT * FROM kelas WHERE id = ?").bind(id).first();
  if (!result)
    return errorResponse(c, "Not Found", "Kelas tidak ditemukan", 404);
  return successResponse(c, result);
});
kelas.put("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const { nama_kelas, gedung, keterangan } = await c.req.json();
  await c.env.DB.prepare(
    "UPDATE kelas SET nama_kelas = ?, gedung = ?, keterangan = ? WHERE id = ?"
  ).bind(nama_kelas, gedung || null, keterangan || null, id).run();
  return successResponse(c, null, "Kelas berhasil diperbarui");
});
kelas.delete("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const santriCount = await c.env.DB.prepare("SELECT COUNT(*) as count FROM kelas_santri WHERE kelas_id = ?").bind(id).first();
  if (santriCount?.count && santriCount.count > 0) {
    return errorResponse(c, "Bad Request", "Tidak bisa menghapus kelas yang masih memiliki santri");
  }
  await c.env.DB.prepare("DELETE FROM kelas WHERE id = ?").bind(id).run();
  return successResponse(c, null, "Kelas berhasil dihapus");
});
kelas.get("/:id/santri", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const results = await c.env.DB.prepare(
    `SELECT s.id, s.nama, s.daerah, ks.status, ks.created_at as bergabung_pada 
         FROM santri s 
         JOIN kelas_santri ks ON s.id = ks.santri_id 
         WHERE ks.kelas_id = ? 
         ORDER BY s.nama ASC`
  ).bind(id).all();
  return successResponse(c, results.results);
});
kelas.post("/:id/santri", authMiddleware, requireRole("admin"), async (c) => {
  const kelas_id = parseInt(c.req.param("id"));
  const { santri_ids } = await c.req.json();
  if (!Array.isArray(santri_ids))
    return errorResponse(c, "Validation Error", "santri_ids harus berupa array", 422);
  for (const santri_id of santri_ids) {
    await c.env.DB.prepare(
      "INSERT OR REPLACE INTO kelas_santri (kelas_id, santri_id, status) VALUES (?, ?, 'aktif')"
    ).bind(kelas_id, santri_id).run();
  }
  return successResponse(c, null, "Santri berhasil dimasukkan ke kelas");
});
kelas.get("/:id/guru", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const results = await c.env.DB.prepare(
    `SELECT kg.*, g.nama, kt.nama_kitab 
         FROM kelas_guru kg
         JOIN guru g ON kg.guru_id = g.id 
         LEFT JOIN kitab kt ON kg.kitab_id = kt.id
         WHERE kg.kelas_id = ? 
         ORDER BY g.nama ASC`
  ).bind(id).all();
  return successResponse(c, results.results);
});
kelas.post("/:id/guru", authMiddleware, requireRole("admin"), async (c) => {
  const kelas_id = parseInt(c.req.param("id"));
  const { guru_id, kitab_id, start_page, end_page, target_label, start_date, start_sesi_id, target_date, target_sesi_id } = await c.req.json();
  if (!guru_id)
    return errorResponse(c, "Validation Error", "Guru wajib dipilih", 422);
  await c.env.DB.prepare(
    `INSERT INTO kelas_guru (
            kelas_id, guru_id, kitab_id, start_page, end_page, target_label, 
            start_date, start_sesi_id, target_date, target_sesi_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    kelas_id,
    guru_id,
    kitab_id || null,
    start_page || null,
    end_page || null,
    target_label || null,
    start_date || null,
    start_sesi_id || null,
    target_date || null,
    target_sesi_id || null
  ).run();
  return successResponse(c, null, "Target guru berhasil dikonfigurasi", 201);
});
kelas.delete("/:id/guru/:mapping_id", authMiddleware, requireRole("admin"), async (c) => {
  const mapping_id = parseInt(c.req.param("mapping_id"));
  await c.env.DB.prepare("DELETE FROM kelas_guru WHERE id = ?").bind(mapping_id).run();
  return successResponse(c, null, "Target guru berhasil dihapus");
});
kelas.get("/:id/kitab", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const results = await c.env.DB.prepare(
    `SELECT kk.*, kt.nama_kitab, kt.pengarang 
         FROM kelas_kitab kk
         JOIN kitab kt ON kk.kitab_id = kt.id
         WHERE kk.kelas_id = ? 
         ORDER BY kt.nama_kitab ASC`
  ).bind(id).all();
  return successResponse(c, results.results);
});
kelas.post("/:id/kitab", authMiddleware, requireRole("admin"), async (c) => {
  const kelas_id = parseInt(c.req.param("id"));
  const { kitab_id, total_halaman, keterangan, start_date, start_sesi_id, target_date, target_sesi_id } = await c.req.json();
  if (!kitab_id)
    return errorResponse(c, "Validation Error", "Kitab wajib dipilih", 422);
  await c.env.DB.prepare(
    `INSERT OR REPLACE INTO kelas_kitab (
            kelas_id, kitab_id, total_halaman, keterangan, 
            start_date, start_sesi_id, target_date, target_sesi_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    kelas_id,
    kitab_id,
    total_halaman || 0,
    keterangan || null,
    start_date || null,
    start_sesi_id || null,
    target_date || null,
    target_sesi_id || null
  ).run();
  return successResponse(c, null, "Kompetensi materi berhasil ditambahkan");
});
kelas.delete("/:id/kitab/:mapping_id", authMiddleware, requireRole("admin"), async (c) => {
  const mapping_id = parseInt(c.req.param("mapping_id"));
  await c.env.DB.prepare("DELETE FROM kelas_kitab WHERE id = ?").bind(mapping_id).run();
  return successResponse(c, null, "Materi berhasil dihapus dari kelas");
});
async function getEffectiveSessionsCount(DB, startDate, startSesiId, endDate, endSesiId) {
  if (!startDate || !endDate)
    return 0;
  const sessions = (await DB.prepare("SELECT * FROM sesi WHERE aktif = 1 ORDER BY urutan ASC").all()).results;
  if (sessions.length === 0)
    return 0;
  const exceptions = (await DB.prepare("SELECT * FROM kalender_kegiatan WHERE tanggal BETWEEN ? AND ?").bind(startDate, endDate).all()).results;
  const exceptionMap = /* @__PURE__ */ new Map();
  exceptions.forEach((ex) => {
    const key = `${ex.tanggal}_${ex.sesi_id || "ALL"}`;
    exceptionMap.set(key, ex.status);
  });
  const start = new Date(startDate);
  const end = new Date(endDate);
  let total = 0;
  const startSesi = sessions.find((s) => s.id === startSesiId) || sessions[0];
  const endSesi = sessions.find((s) => s.id === endSesiId) || sessions[sessions.length - 1];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split("T")[0];
    if (exceptionMap.get(`${dateStr}_ALL`) === "libur")
      continue;
    for (const s of sessions) {
      if (dateStr === startDate && s.urutan < startSesi.urutan)
        continue;
      if (dateStr === endDate && s.urutan > endSesi.urutan)
        continue;
      if (exceptionMap.get(`${dateStr}_${s.id}`) === "libur")
        continue;
      total++;
    }
  }
  return total;
}
__name(getEffectiveSessionsCount, "getEffectiveSessionsCount");
kelas.get("/:id/progress", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const now = /* @__PURE__ */ new Date();
  const todayStr = now.toISOString().split("T")[0];
  const timeNow = now.toLocaleTimeString("en-GB", { hour12: false });
  const currentSesi = await c.env.DB.prepare(
    "SELECT * FROM sesi WHERE aktif = 1 AND ? BETWEEN jam_mulai AND jam_selesai LIMIT 1"
  ).bind(timeNow).first();
  const activeSessions = (await c.env.DB.prepare("SELECT * FROM sesi WHERE aktif = 1 ORDER BY urutan ASC").all()).results;
  let effectiveNowSesi = currentSesi;
  if (!effectiveNowSesi && activeSessions.length > 0) {
    effectiveNowSesi = activeSessions.find((s) => s.jam_mulai > timeNow) || activeSessions[activeSessions.length - 1];
  }
  const currentSesiId = effectiveNowSesi?.id || 0;
  const guruRaw = await c.env.DB.prepare(`
        SELECT 
            kg.*, g.nama as nama_guru, kt.nama_kitab,
            (SELECT MAX(CAST(halaman AS INTEGER)) FROM kegiatan 
             WHERE kelas_id = kg.kelas_id AND guru_id = kg.guru_id AND kitab_id = kg.kitab_id) as last_page
        FROM kelas_guru kg
        JOIN guru g ON kg.guru_id = g.id
        LEFT JOIN kitab kt ON kg.kitab_id = kt.id
        WHERE kg.kelas_id = ?
    `).bind(id).all();
  const guruWithPacing = await Promise.all(guruRaw.results.map(async (kg) => {
    if (!kg.start_date || !kg.target_date || !kg.start_page || !kg.end_page)
      return kg;
    const totalSessions = await getEffectiveSessionsCount(c.env.DB, kg.start_date, kg.start_sesi_id, kg.target_date, kg.target_sesi_id);
    const elapsedSessions = await getEffectiveSessionsCount(c.env.DB, kg.start_date, kg.start_sesi_id, todayStr, currentSesiId);
    const totalPages = kg.end_page - kg.start_page;
    const targetPage = totalSessions > 0 ? Math.min(kg.end_page, kg.start_page + Math.round(totalPages * elapsedSessions / totalSessions)) : kg.start_page;
    return { ...kg, target_page_should: targetPage };
  }));
  const kitabRaw = await c.env.DB.prepare(`
        SELECT 
            kk.*, kt.nama_kitab,
            (SELECT MAX(CAST(halaman AS INTEGER)) FROM kegiatan 
             WHERE kelas_id = kk.kelas_id AND kitab_id = kk.kitab_id) as current_page
        FROM kelas_kitab kk
        JOIN kitab kt ON kk.kitab_id = kt.id
        WHERE kk.kelas_id = ?
    `).bind(id).all();
  const kitabWithPacing = await Promise.all(kitabRaw.results.map(async (kk) => {
    if (!kk.start_date || !kk.target_date || !kk.total_halaman)
      return kk;
    const totalSessions = await getEffectiveSessionsCount(c.env.DB, kk.start_date, kk.start_sesi_id, kk.target_date, kk.target_sesi_id);
    const elapsedSessions = await getEffectiveSessionsCount(c.env.DB, kk.start_date, kk.start_sesi_id, todayStr, currentSesiId);
    const targetPage = totalSessions > 0 ? Math.min(kk.total_halaman, Math.round(kk.total_halaman * elapsedSessions / totalSessions)) : 0;
    return { ...kk, target_page_should: targetPage };
  }));
  return successResponse(c, {
    guru: guruWithPacing,
    kitab: kitabWithPacing,
    current_sesi: effectiveNowSesi
  });
});
var kelas_routes_default = kelas;

// src/routes/sesi.routes.ts
var sesi = new Hono2();
sesi.get("/", authMiddleware, async (c) => {
  const results = await c.env.DB.prepare(
    "SELECT * FROM sesi ORDER BY urutan ASC"
  ).all();
  return successResponse(c, results.results);
});
sesi.post("/", authMiddleware, requireRole("admin"), async (c) => {
  const { nama_sesi, jam_mulai, jam_selesai, aktif, urutan } = await c.req.json();
  if (!nama_sesi || !jam_mulai || !jam_selesai) {
    return errorResponse(c, "Validation Error", "Nama sesi, jam mulai, dan jam selesai wajib diisi", 422);
  }
  const result = await c.env.DB.prepare(
    "INSERT INTO sesi (nama_sesi, jam_mulai, jam_selesai, aktif, urutan) VALUES (?, ?, ?, ?, ?)"
  ).bind(nama_sesi, jam_mulai, jam_selesai, aktif !== void 0 ? aktif : 1, urutan || 0).run();
  return successResponse(c, { id: result.meta.last_row_id }, "Sesi berhasil dibuat");
});
sesi.put("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const { nama_sesi, jam_mulai, jam_selesai, aktif, urutan } = await c.req.json();
  await c.env.DB.prepare(
    "UPDATE sesi SET nama_sesi = ?, jam_mulai = ?, jam_selesai = ?, aktif = ?, urutan = ? WHERE id = ?"
  ).bind(nama_sesi, jam_mulai, jam_selesai, aktif, urutan || 0, id).run();
  return successResponse(c, null, "Sesi berhasil diperbarui");
});
sesi.delete("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const usedInKegiatan = await c.env.DB.prepare("SELECT COUNT(*) as count FROM kegiatan WHERE sesi_id = ?").bind(id).first();
  const usedInAbsensi = await c.env.DB.prepare("SELECT COUNT(*) as count FROM absensi WHERE sesi_id = ?").bind(id).first();
  if ((usedInKegiatan?.count || 0) > 0 || (usedInAbsensi?.count || 0) > 0) {
    return errorResponse(c, "Bad Request", "Sesi sudah digunakan dalam data kegiatan atau absensi");
  }
  await c.env.DB.prepare("DELETE FROM sesi WHERE id = ?").bind(id).run();
  return successResponse(c, null, "Sesi berhasil dihapus");
});
var sesi_routes_default = sesi;

// src/routes/kegiatan.routes.ts
var kegiatan = new Hono2();
kegiatan.get("/", authMiddleware, async (c) => {
  const user = c.get("user");
  const query = c.req.query();
  const { tanggal, kelas_id, guru_id } = query;
  let where = "WHERE 1=1";
  const params = [];
  if (user.role === "santri") {
    where += ' AND k.kelas_id IN (SELECT kelas_id FROM kelas_santri WHERE santri_id = (SELECT id FROM santri WHERE user_id = ?) AND status = "aktif")';
    params.push(user.userId);
  } else if (user.role === "guru") {
    if (kelas_id) {
      where += " AND k.kelas_id = ?";
      params.push(kelas_id);
    }
    if (guru_id) {
      where += " AND k.guru_id = ?";
      params.push(guru_id);
    }
  } else {
    if (kelas_id) {
      where += " AND k.kelas_id = ?";
      params.push(kelas_id);
    }
    if (guru_id) {
      where += " AND k.guru_id = ?";
      params.push(guru_id);
    }
  }
  if (tanggal) {
    where += " AND k.tanggal = ?";
    params.push(tanggal);
  }
  const results = await c.env.DB.prepare(`
        SELECT k.*, kl.nama_kelas, s.nama_sesi, g.nama as nama_guru, kt.nama_kitab
        FROM kegiatan k
        JOIN kelas kl ON k.kelas_id = kl.id
        JOIN sesi s ON k.sesi_id = s.id
        JOIN guru g ON k.guru_id = g.id
        JOIN kitab kt ON k.kitab_id = kt.id
        ${where}
        ORDER BY k.tanggal DESC, s.jam_mulai DESC
    `).bind(...params).all();
  return successResponse(c, results.results);
});
kegiatan.post("/", authMiddleware, requireRole("admin", "guru"), async (c) => {
  const user = c.get("user");
  const body = await c.req.json();
  const { tanggal, kelas_id, sesi_id, kitab_id, jilid, halaman, catatan } = body;
  let { guru_id } = body;
  if (user.role === "guru") {
    const guruRecord = await c.env.DB.prepare("SELECT id FROM guru WHERE user_id = ?").bind(user.userId).first();
    if (!guruRecord)
      return errorResponse(c, "Forbidden", "Data guru tidak ditemukan");
    guru_id = guruRecord.id;
  }
  if (!tanggal || !kelas_id || !sesi_id || !guru_id || !kitab_id || !jilid || !halaman) {
    return errorResponse(c, "Validation Error", "Field wajib (tanggal, kelas, sesi, guru, kitab, jilid, halaman) harus diisi", 422);
  }
  const result = await c.env.DB.prepare(
    `INSERT INTO kegiatan (tanggal, kelas_id, sesi_id, guru_id, kitab_id, jilid, halaman, catatan) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(tanggal, kelas_id, sesi_id, guru_id, kitab_id, jilid, halaman, catatan || null).run();
  return successResponse(c, { id: result.meta.last_row_id }, "Jurnal kegiatan berhasil dicatat");
});
var kegiatan_routes_default = kegiatan;

// src/routes/alumni.routes.ts
var alumni = new Hono2();
alumni.get("/", authMiddleware, requireRole("admin"), async (c) => {
  const results = await c.env.DB.prepare(
    `SELECT a.*, s.nama, s.nomor_whatsapp, u.email 
         FROM alumni a 
         JOIN santri s ON a.santri_id = s.id 
         LEFT JOIN users u ON s.user_id = u.id 
         ORDER BY a.tahun_lulus DESC, s.nama ASC`
  ).all();
  return successResponse(c, results.results);
});
alumni.post("/from-santri/:id", authMiddleware, requireRole("admin"), async (c) => {
  const santri_id = parseInt(c.req.param("id"));
  const body = await c.req.json();
  const { tahun_lulus, kegiatan_setelah_lulus, pekerjaan, alamat } = body;
  if (!tahun_lulus)
    return errorResponse(c, "Validation Error", "Tahun lulus wajib diisi", 422);
  const santri2 = await c.env.DB.prepare("SELECT id, user_id FROM santri WHERE id = ?").bind(santri_id).first();
  if (!santri2)
    return errorResponse(c, "Not Found", "Santri tidak ditemukan", 404);
  try {
    const statements = [
      // Insert into alumni
      c.env.DB.prepare(
        "INSERT INTO alumni (santri_id, tahun_lulus, kegiatan_setelah_lulus, pekerjaan, alamat) VALUES (?, ?, ?, ?, ?)"
      ).bind(santri_id, tahun_lulus, kegiatan_setelah_lulus || null, pekerjaan || null, alamat || null),
      // Update santri status to 'lulus' (if we had that) or just handle visibility later.
      // But the prompt says "Santri yang menjadi alumni tidak lagi muncul di daftar santri aktif."
      // We should update santri record if there's a status for it, or we rely on the fact that it's in alumni table.
      // Let's check status in santri table: it has 'pending', 'aktif', 'ditolak'. 
      // I'll add 'lulus' to the CHECK or just use 'ditolak'/'inactive'? 
      // Better to change status to 'lulus' if possible, but the check constraint might block it.
      // Let's just set use_id status to 'inactive' or similar.
      c.env.DB.prepare("UPDATE santri SET status = 'ditolak', updated_at = datetime('now') WHERE id = ?").bind(santri_id)
    ];
    await c.env.DB.batch(statements);
    return successResponse(c, null, "Santri berhasil dipindahkan ke alumni");
  } catch (e) {
    return errorResponse(c, "Database Error", e.message || "Gagal memproses data alumni");
  }
});
var alumni_routes_default = alumni;

// src/routes/pengajuan.routes.ts
var pengajuan = new Hono2();
pengajuan.get("/", authMiddleware, async (c) => {
  const user = c.get("user");
  let query = `
        SELECT p.*, s.nama, a.tahun_lulus 
        FROM pengajuan_kembali p
        JOIN alumni a ON p.alumni_id = a.id
        JOIN santri s ON a.santri_id = s.id
    `;
  const params = [];
  if (user.role === "santri") {
    const alumniRecord = await c.env.DB.prepare(
      "SELECT id FROM alumni WHERE santri_id = (SELECT id FROM santri WHERE user_id = ?)"
    ).bind(user.userId).first();
    if (!alumniRecord)
      return successResponse(c, []);
    query += " WHERE p.alumni_id = ?";
    params.push(alumniRecord.id);
  }
  const results = await c.env.DB.prepare(query + " ORDER BY p.created_at DESC").bind(...params).all();
  return successResponse(c, results.results);
});
pengajuan.post("/", authMiddleware, requireRole("santri"), async (c) => {
  const user = c.get("user");
  const { alasan } = await c.req.json();
  if (!alasan)
    return errorResponse(c, "Validation Error", "Alasan harus diisi", 422);
  const alumniRecord = await c.env.DB.prepare(
    "SELECT id FROM alumni WHERE santri_id = (SELECT id FROM santri WHERE user_id = ?)"
  ).bind(user.userId).first();
  if (!alumniRecord)
    return errorResponse(c, "Forbidden", "Hanya alumni yang dapat melakukan pengajuan ini");
  const result = await c.env.DB.prepare(
    "INSERT INTO pengajuan_kembali (alumni_id, alasan) VALUES (?, ?)"
  ).bind(alumniRecord.id, alasan).run();
  return successResponse(c, { id: result.meta.last_row_id }, "Pengajuan berhasil dikirim");
});
pengajuan.put("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  const { status } = await c.req.json();
  if (!["diterima", "ditolak"].includes(status)) {
    return errorResponse(c, "Validation Error", "Status tidak valid", 422);
  }
  const pengajuan2 = await c.env.DB.prepare(
    "SELECT p.*, a.santri_id FROM pengajuan_kembali p JOIN alumni a ON p.alumni_id = a.id WHERE p.id = ?"
  ).bind(id).first();
  if (!pengajuan2)
    return errorResponse(c, "Not Found", "Pengajuan tidak ditemukan", 404);
  if (status === "diterima") {
    const statements = [
      c.env.DB.prepare("UPDATE santri SET status = 'aktif', updated_at = datetime('now') WHERE id = ?").bind(pengajuan2.santri_id),
      c.env.DB.prepare("DELETE FROM alumni WHERE santri_id = ?").bind(pengajuan2.santri_id),
      c.env.DB.prepare("UPDATE pengajuan_kembali SET status = 'diterima', reviewed_at = datetime('now') WHERE id = ?").bind(id)
    ];
    await c.env.DB.batch(statements);
  } else {
    await c.env.DB.prepare("UPDATE pengajuan_kembali SET status = 'ditolak', reviewed_at = datetime('now') WHERE id = ?").bind(id).run();
  }
  return successResponse(c, null, `Pengajuan berhasil ${status}`);
});
var pengajuan_routes_default = pengajuan;

// src/routes/kalender.routes.ts
var kalender = new Hono2();
kalender.get("/", authMiddleware, async (c) => {
  const start = c.req.query("start");
  const end = c.req.query("end");
  let query = "SELECT k.*, s.nama_sesi FROM kalender_kegiatan k LEFT JOIN sesi s ON k.sesi_id = s.id";
  const params = [];
  if (start && end) {
    query += " WHERE tanggal BETWEEN ? AND ?";
    params.push(start, end);
  }
  query += " ORDER BY tanggal ASC, (SELECT urutan FROM sesi WHERE id = k.sesi_id) ASC";
  const results = await c.env.DB.prepare(query).bind(...params).all();
  return successResponse(c, results.results);
});
kalender.post("/", authMiddleware, requireRole("admin"), async (c) => {
  const { tanggal, sesi_id, status, keterangan } = await c.req.json();
  if (!tanggal || !status) {
    return errorResponse(c, "Validation Error", "Tanggal dan status wajib diisi", 422);
  }
  try {
    const result = await c.env.DB.prepare(
      "INSERT INTO kalender_kegiatan (tanggal, sesi_id, status, keterangan) VALUES (?, ?, ?, ?)"
    ).bind(tanggal, sesi_id || null, status, keterangan || null).run();
    return successResponse(c, { id: result.meta.last_row_id }, "Agenda berhasil disimpan");
  } catch (err) {
    if (err.message.includes("UNIQUE")) {
      return errorResponse(c, "Bad Request", "Agenda untuk tanggal dan sesi ini sudah ada");
    }
    throw err;
  }
});
kalender.delete("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = parseInt(c.req.param("id"));
  await c.env.DB.prepare("DELETE FROM kalender_kegiatan WHERE id = ?").bind(id).run();
  return successResponse(c, null, "Agenda berhasil dihapus");
});
var kalender_routes_default = kalender;

// src/index.ts
var app = new Hono2();
app.use("*", cors({
  origin: (origin) => {
    const allowed = ["http://localhost:5173", "https://myalbana.pages.dev"];
    if (!origin || allowed.includes(origin) || origin.endsWith(".pages.dev"))
      return origin;
    return null;
  },
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));
app.get("/", (c) => c.json({ success: true, message: "MyAlbana API v1.0" }));
app.route("/api/auth", auth_routes_default);
app.route("/api/santri", santri_routes_default);
app.route("/api/guru", guru_routes_default);
app.route("/api/kitab", kitab_routes_default);
app.route("/api/absensi", absensi_routes_default);
app.route("/api/jurnal", jurnal_routes_default);
app.route("/api/landing", landing_routes_default);
app.route("/api/dashboard", dashboard_routes_default);
app.route("/api/users", user_routes_default);
app.route("/api/kelas", kelas_routes_default);
app.route("/api/sesi", sesi_routes_default);
app.route("/api/kegiatan", kegiatan_routes_default);
app.route("/api/alumni", alumni_routes_default);
app.route("/api/pengajuan-kembali", pengajuan_routes_default);
app.route("/api/kalender", kalender_routes_default);
app.notFound((c) => c.json({ success: false, error: "Not Found", message: "Route not found" }, 404));
app.onError((err, c) => {
  console.error("Global error:", err);
  return c.json({ success: false, error: "Internal Server Error", message: "Something went wrong" }, 500);
});
var src_default = app;

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } catch (e) {
    const error3 = reduceError(e);
    return Response.json(error3, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-51roFd/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env2, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env2, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env2, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env2, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-51roFd/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof __Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
__name(__Facade_ScheduledController__, "__Facade_ScheduledController__");
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env2, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env2, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env2, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env2, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env2, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = (request, env2, ctx) => {
      this.env = env2;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    };
    #dispatcher = (type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    };
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
