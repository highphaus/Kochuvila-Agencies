import React from 'react';
import AdminDashboardClient from './AdminDashboardClient';
import { fetchProducts, fetchOrders, fetchCategories, fetchBrands, fetchStoreSettings } from '@/lib/api';

export const revalidate = 0;

export const metadata = {
  title: 'Admin Management Portal | Kochuvila Agencies',
  description: 'Manage store orders, products catalog, pricing, and showroom inventory.',
};

export default async function AdminPage() {
  const [productsData, orders, categories, brands, settings] = await Promise.all([
    fetchProducts({ limit: 100 }),
    fetchOrders(),
    fetchCategories(),
    fetchBrands(),
    fetchStoreSettings(),
  ]);

  return (
    <AdminDashboardClient
      initialProducts={productsData.products}
      initialOrders={orders}
      initialCategories={categories}
      initialBrands={brands}
      initialSettings={settings}
    />
  );
}
