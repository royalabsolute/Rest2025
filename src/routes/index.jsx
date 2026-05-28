import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';

// project import
import MainRoutes from './MainRoutes';

// render - landing page
const LandingPage = lazy(() => import('../views/landing/LandingPage'));
const Nosotros = lazy(() => import('../views/landing/Nosotros'));
const MarcoLegal = lazy(() => import('../views/landing/MarcoLegal'));
const ManualUsuario = lazy(() => import('../views/landing/ManualUsuario'));

// render - legal pages
const Privacidad = lazy(() => import('../views/landing/Privacidad'));
const Terminos = lazy(() => import('../views/landing/Terminos'));
const Cookies = lazy(() => import('../views/landing/Cookies'));

// render - auth pages
const Login = lazy(() => import('../views/auth/login'));
const Register = lazy(() => import('../views/auth/register'));
const ForgotPassword = lazy(() => import('../views/auth/forgot-password'));

// ==============================|| ROUTING RENDER ||============================== //

const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <LandingPage />
    },
    {
      path: '/nosotros',
      element: <Nosotros />
    },
    {
      path: '/marco-legal',
      element: <MarcoLegal />
    },
    {
      path: '/manual',
      element: <ManualUsuario />
    },
    {
      path: '/privacidad',
      element: <Privacidad />
    },
    {
      path: '/terminos',
      element: <Terminos />
    },
    {
      path: '/cookies',
      element: <Cookies />
    },
    {
      path: '/login',
      element: <Login />
    },
    {
      path: '/register',
      element: <Register />
    },
    {
      path: '/forgot-password',
      element: <ForgotPassword />
    },
    MainRoutes
  ],
  { 
    basename: import.meta.env.VITE_APP_BASE_NAME,
    future: {
      v7_startTransition: true,
      v7_relativeSplatPath: true
    }
  }
);

export default router;
