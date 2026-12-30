import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProductForm from '../../components/common/ProductForm';
import productService from '../../services/productService';
import type { ProductFormData } from '../../types';
import { useToast } from '../../context/ToastContext';

export const ProductCreate: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSubmit = async (data: ProductFormData) => {
    setIsSubmitting(true);
    try {
      const created = await productService.createProduct(data);
      success(`Product "${created.name}" created successfully.`);
      navigate(`/products/${created.id}`);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to create product. Please verify fields and unique SKU constraints.';
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Add New Product</h1>
        <p className="text-sm text-slate-500 mt-1">
          Define SKU, pricing tiers, GST tax rules, and initial inventory thresholds.
        </p>
      </div>

      <ProductForm onSubmit={handleSubmit} isSubmitting={isSubmitting} isEdit={false} />
    </div>
  );
};

export default ProductCreate;
