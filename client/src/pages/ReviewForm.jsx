import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'

// /reviews/new  -> write a new review
// /reviews/:id  -> edit (or delete) an existing one

const defaults = { courseCode: '', rating: 5, comment: '' }

export default function ReviewForm() {
  const nav = useNavigate()
  const { id } = useParams()
  const [form, setForm] = useState(defaults)
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')

    // Both routes render this same component, so going from an Edit page to
    // "Write Review" keeps the old state around. Start from a blank form.
    if (!id) {
      setForm(defaults)
      return
    }

    // If the id changes (or we leave the page) before the request finishes,
    // ignore the old response so it doesn't overwrite the form.
    let ignore = false
    api.get('/reviews/' + id)
      .then(res => {
        if (ignore) return
        const { courseCode, rating, comment } = res.data.review
        setForm({ courseCode, rating, comment: comment || '' })
      })
      .catch(err => {
        if (ignore) return
        setError(err?.response?.data?.message || 'Could not load review')
      })
    return () => { ignore = true }
  }, [id])

  function onChange(e) {
    const { name, value } = e.target
    // select values are always strings, the API wants rating as a number
    setForm(prev => ({ ...prev, [name]: name === 'rating' ? Number(value) : value }))
  }

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    // only these three fields: the server sets reviewedBy from the token
    const body = { courseCode: form.courseCode, rating: form.rating, comment: form.comment }
    try {
      if (id) {
        await api.patch('/reviews/' + id, body)
      } else {
        await api.post('/reviews', body)
      }
      nav('/reviews')
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not save review')
    }
  }

  async function onDelete() {
    if (!window.confirm('Delete this review?')) return
    setError('')
    try {
      await api.delete('/reviews/' + id)
      nav('/reviews')
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not delete review')
    }
  }

  return (
    <div className="max-w-lg mx-auto card">
      <h1 className="text-xl font-semibold mb-4">{id ? 'Edit' : 'Write'} Review</h1>
      <form onSubmit={onSubmit} className="space-y-3">
        <input
          className="input"
          name="courseCode"
          placeholder="Course code (e.g. CS101)"
          aria-label="Course code"
          value={form.courseCode}
          onChange={onChange}
        />
        <select
          className="input"
          name="rating"
          aria-label="Rating"
          value={form.rating}
          onChange={onChange}
        >
          {[1, 2, 3, 4, 5].map(n => (
            <option key={n} value={n}>{n} / 5</option>
          ))}
        </select>
        <textarea
          className="input"
          name="comment"
          rows={3}
          placeholder="Comment (optional)"
          aria-label="Comment"
          value={form.comment}
          onChange={onChange}
        />
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <div className="flex gap-2">
          <button className="btn" type="submit">Save</button>
          {/* type="button" so clicking Delete doesn't also submit the form */}
          {id && <button className="btn" type="button" onClick={onDelete}>Delete</button>}
        </div>
      </form>
    </div>
  )
}
