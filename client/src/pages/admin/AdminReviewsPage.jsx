import { useEffect, useState } from 'react';
import { FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../../services/axios.js';

export default function AdminReviewsPage() {
  const [tab, setTab] = useState('reviews');
  const [reviews, setReviews] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [answerDrafts, setAnswerDrafts] = useState({});
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [revRes, qaRes] = await Promise.all([
        api.get('/admin/reviews'),
        api.get('/admin/questions'),
      ]);
      setReviews(revRes.data.reviews || []);
      setQuestions(qaRes.data.questions || []);
    } catch {
      toast.error('Failed to load reviews & Q&A');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteReview = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await api.delete(`/admin/reviews/${id}`);
      toast.success('Review deleted');
      await loadData();
    } catch {
      toast.error('Could not delete review');
    }
  };

  const handleAnswerQuestion = async (id) => {
    const answer = (answerDrafts[id] || '').trim();
    if (!answer) return;
    try {
      await api.patch(`/admin/questions/${id}/answer`, { answer });
      toast.success('Answer saved');
      await loadData();
    } catch {
      toast.error('Could not save answer');
    }
  };

  const handleDeleteQuestion = async (id) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      await api.delete(`/admin/questions/${id}`);
      toast.success('Question deleted');
      await loadData();
    } catch {
      toast.error('Could not delete question');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-bold text-gray-900">Reviews &amp; Q&amp;A Moderation</h1>
        <div className="flex rounded border border-gray-300 bg-white text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={`px-3 py-1.5 ${tab === 'reviews' ? 'bg-navy text-white' : 'text-gray-700'}`}
          >
            Reviews ({reviews.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('questions')}
            className={`px-3 py-1.5 ${tab === 'questions' ? 'bg-navy text-white' : 'text-gray-700'}`}
          >
            Product Q&amp;A ({questions.length})
          </button>
        </div>
      </div>

      {tab === 'reviews' ? (
        <div className="overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
              <tr>
                <th className="px-3 py-2.5">Product</th>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Rating</th>
                <th className="px-3 py-2.5">Comment</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-gray-500">
                    Loading...
                  </td>
                </tr>
              ) : reviews.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-gray-500">
                    No reviews yet.
                  </td>
                </tr>
              ) : (
                reviews.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2.5 font-semibold text-gray-900">{r.product_name}</td>
                    <td className="px-3 py-2.5 text-gray-600">{r.user_name}</td>
                    <td className="px-3 py-2.5 font-bold text-accent-hover">{r.rating} ★</td>
                    <td className="max-w-xs truncate px-3 py-2.5 text-gray-700">{r.comment}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(r.id)}
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                        aria-label="Delete review"
                      >
                        <FiTrash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.length === 0 ? (
            <div className="rounded border border-gray-200 bg-white p-6 text-center text-xs text-gray-500">
              No customer questions yet.
            </div>
          ) : (
            questions.map((q) => (
              <article key={q.id} className="rounded border border-gray-200 bg-white p-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-navy">{q.product_name}</div>
                    <div className="mt-1 font-semibold text-gray-900">
                      Q: {q.question}{' '}
                      <span className="font-normal text-gray-400">by {q.user_name}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="rounded p-1 text-red-600 hover:bg-red-50"
                  >
                    <FiTrash2 className="h-4 w-4" />
                  </button>
                </div>

                {q.answer && (
                  <div className="mt-2 rounded bg-emerald-50 p-2 text-emerald-900">
                    <strong>Current Answer:</strong> {q.answer}
                  </div>
                )}

                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={answerDrafts[q.id] ?? q.answer ?? ''}
                    onChange={(e) =>
                      setAnswerDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Write official TicTech answer..."
                    className="flex-1 rounded border border-gray-300 px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => handleAnswerQuestion(q.id)}
                    className="rounded bg-accent px-3 py-1.5 font-semibold text-navy hover:bg-accent-hover"
                  >
                    Save Answer
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
