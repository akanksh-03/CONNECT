import { io } from 'socket.io-client';

// One shared connection. AuthContext connects it after login and disconnects on logout.
const socket = io({ withCredentials: true, autoConnect: false });

export default socket;
