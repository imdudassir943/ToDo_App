import { useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../modules/auth/AuthContext'

interface Todo {
  id: number
  title: string
  description: string
  is_completed: boolean
  created_at: string
  updated_at: string
}

export default function TodosPage() {
  const { logout } = useAuth()
  const [todos, setTodos] = useState<Todo[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadTodos() {
    setLoading(true)
    const { data } = await axios.get<Todo[]>('/todos/')
    setTodos(data)
    setLoading(false)
  }

  useEffect(() => {
    loadTodos()
  }, [])

  async function createTodo(e: React.FormEvent) {
    e.preventDefault()
    const { data } = await axios.post<Todo>('/todos/', { title, description })
    setTodos((prev) => [data, ...prev])
    setTitle('')
    setDescription('')
  }

  async function toggleTodo(todo: Todo) {
    const { data } = await axios.patch<Todo>(`/todos/${todo.id}/`, { is_completed: !todo.is_completed })
    setTodos((prev) => prev.map(t => t.id === data.id ? data : t))
  }

  async function deleteTodo(todo: Todo) {
    await axios.delete(`/todos/${todo.id}/`)
    setTodos((prev) => prev.filter(t => t.id !== todo.id))
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="font-semibold text-xl">My Todos</h1>
          <button className="text-sm text-red-600" onClick={logout}>Logout</button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto p-4">
        <form onSubmit={createTodo} className="bg-white rounded-lg border p-4 shadow-sm grid gap-3 sm:grid-cols-3">
          <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-md border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:col-span-1" />
          <input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-md border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:col-span-1" />
          <button className="bg-indigo-600 text-white rounded-md px-4 py-2 hover:bg-indigo-700 sm:col-span-1">Add</button>
        </form>

        <section className="mt-6 grid gap-3">
          {loading ? (
            <p className="text-center text-gray-500">Loading...</p>
          ) : todos.length === 0 ? (
            <p className="text-center text-gray-500">No todos yet. Create one!</p>
          ) : (
            <ul className="grid gap-3">
              {todos.map(todo => (
                <li key={todo.id} className="bg-white border rounded-lg p-4 flex items-start justify-between">
                  <div>
                    <h3 className={`font-medium ${todo.is_completed ? 'line-through text-gray-500' : ''}`}>{todo.title}</h3>
                    {todo.description && (
                      <p className="text-sm text-gray-600 mt-1">{todo.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => toggleTodo(todo)} className="text-sm text-indigo-600 hover:underline">
                      {todo.is_completed ? 'Undo' : 'Complete'}
                    </button>
                    <button onClick={() => deleteTodo(todo)} className="text-sm text-red-600 hover:underline">
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}
