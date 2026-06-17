import { SocketProvider } from './contexts/SocketContext';
import { UserProvider } from './contexts/UserContext';
import { CallProvider } from './contexts/CallContext';
import { AppRouter } from './routes/Approute';
import { CallOverlay } from './components/call/CallOverlay';

function App() {
  return (
    <SocketProvider>
      <UserProvider>
        <CallProvider>
          <AppRouter />
          <CallOverlay />
        </CallProvider>
      </UserProvider>
    </SocketProvider>
  );
}

export default App;