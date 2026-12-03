import React from "react";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage.jsx";
import Login from "./pages/loginPage.jsx";
import Register from "./pages/RegisterPage.jsx";
import AdminLogin from "./pages/AdminLoginPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import ItemDetail from "./pages/ItemDetail.jsx";
import OrderStatusPage from "./pages/OrderStatusPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import MyListingsPage from "./pages/MyListingsPage.jsx";
import ExplorePage from "./pages/ExplorePage.jsx";

function LandingRoute() {
  const navigate = useNavigate();
  return <LandingPage onNavigate={(path) => navigate(path)} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingRoute />} />
        <Route path="/auth" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/items/:id" element={<ItemDetail />} />
        <Route path="/item/:id" element={<ItemDetail />} />
        <Route path="/orders" element={<OrderStatusPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/my-listings" element={<MyListingsPage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/marketplace" element={<ExplorePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
