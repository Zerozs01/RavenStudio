/** @format */
const net = require("net");

const check = () => {
  const socket = new net.Socket();
  
  // Set a safety timeout to destroy the socket if it hangs
  const timer = setTimeout(() => {
    socket.destroy();
    setTimeout(check, 100);
  }, 200);

  socket.on("connect", () => {
    clearTimeout(timer);
    socket.destroy();
    console.log("⚡ Port 5190 is active. Starting Electron...");
    process.exit(0);
  });
  
  socket.on("error", () => {
    clearTimeout(timer);
    socket.destroy();
    setTimeout(check, 100);
  });

  socket.connect(5190, "127.0.0.1");
};

check();
