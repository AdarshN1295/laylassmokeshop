import { useEffect, useState } from 'react';
import { API_BASE_URL } from './catalog.js';

export function useProductReviews(productId) {
  const [state, setState] = useState({ reviews: [], loading: true, error: '' });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!productId) return;
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) setState({ reviews: [], loading: true, error: '', productId }); });
    fetch(`${API_BASE_URL}/reviews/public/list?productId=${encodeURIComponent(productId)}`, { signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error('Unable to load reviews.');
        if (!controller.signal.aborted) setState({ reviews: data.reviews, loading: false, error: '', productId });
      }).catch(error => { if (!controller.signal.aborted) setState({ reviews: [], loading: false, error: error.message, productId }); });
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener('focus', refresh);
    return () => { controller.abort(); window.removeEventListener('focus', refresh); };
  }, [productId, revision]);
  const current = state.productId === productId ? state : { reviews: [], loading: true, error: '' };
  const total = current.reviews.length;
  const average = total ? current.reviews.reduce((sum, review) => sum + review.rating, 0) / total : 0;
  return { ...current, total, average, retry: () => setRevision(value => value + 1) };
}
