import { Home } from './Home'
import { useSession } from './lib/useSession'
import { Login } from './screens/Login'

function App() {
  const { session, error } = useSession()

  if (session === undefined) return null
  return session ? <Home user={session.user} /> : <Login redirectError={error} />
}

export default App
