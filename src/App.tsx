import { Home } from './Home'
import { useOnline } from './lib/useOnline'
import { useSession } from './lib/useSession'
import { Login } from './screens/Login'
import { Offline } from './screens/Offline'

function App() {
  const { session, error } = useSession()
  const online = useOnline()

  if (!session && !online) return <Offline />
  if (session === undefined) return null
  return session ? <Home user={session.user} /> : <Login redirectError={error} />
}

export default App
