import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ProductForm from '../../components/common/ProductForm';
import productService from '../../services/productService';
import type { Product, ProductFormData } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';

export const ProductEdit: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const data = await productService.getProductById(Number(id));
        setProduct(data);
      } catch (err: unknown) {
        const msg =
          (err as { message?: string })?.message ||
          'Failed to load product details for editing.';
        setErrorMessage(msg);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const handleSubmit = async (data: ProductFormData) => {
    if (!product) return;
    setIsSubmitting(true);
    try {
      const updated = await productService.updateProduct(product.id, data);
      success(`Product "${updated.name}" updated successfully.`);
      navigate(`/products/${updated.id}`);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to update product. Please verify fields and unique constraints.';
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20">
        <LoadingSpinner message="Loading product data..." />
      </div>
    );
  }

  if (errorMessage || !product) {
    return (
      <div className="max-w-4xl mx-auto py-12">
        <ErrorState
          message={errorMessage || 'Product not found.'}
          onRetry={() => navigate('/products')}
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Edit Product: {product.name}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Modify catalog details, pricing structures, and stock threshold boundaries.
        </p>
      </div>

      <ProductForm
        initialValues={{
          sku: product.sku,
          barcode: product.barcode,
          name: product.name,
          description: product.description,
          categoryId: product.categoryId,
          brandId: product.brandId,
          unitId: product.unitId,
          purchasePrice: product.purchasePrice,
          sellingPrice: product.sellingPrice,
          taxPercentage: product.taxPercentage,
          minimumStock: product.minimumStock,
          active: product.active,
          imageUrl: product.imageUrl,
        }}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        isEdit={true}
      />
    </div>
  );
};

export default ProductEdit;
