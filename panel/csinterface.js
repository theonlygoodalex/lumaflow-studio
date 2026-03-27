(function (global) {
  function CSInterface() {}

  CSInterface.prototype.evalScript = function (script, callback) {
    if (!global.__adobe_cep__ || !global.__adobe_cep__.evalScript) {
      if (callback) {
        callback("ERROR:NO_CEP");
      }
      return;
    }

    global.__adobe_cep__.evalScript(script, callback || function () {});
  };

  global.CSInterface = global.CSInterface || CSInterface;
})(window);
