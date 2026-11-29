import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Scrolls back to the top whenever the page (path) changes. */
export default function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}
