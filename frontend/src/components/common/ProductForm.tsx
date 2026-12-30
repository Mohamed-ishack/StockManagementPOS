import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Save, ArrowLeft, Image as ImageIcon, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import FormField from './FormField';
import { LoadingSpinner } from './LoadingSpinner';
import productService from '../../services/productService';
import type { CategoryOption, BrandOption, UnitOption, ProductFormData } from '../../types';

export const productSchema = z.object({
  sku: z
    .string()
    .min(1, 'SKU is required')
    .max(60, 'SKU must not exceed 60 characters')
    .trim(),
  barcode: z
    .string()
    .max(60, 'Barcode must not exceed 60 characters')
    .optional(),
  name: z
    .string()
    .min(1, 'Product name is required')
    .max(200, 'Product name must not exceed 200 characters')
    .trim(),
  description: z.string().optional(),
  categoryId: z.coerce.number().min(1, 'Category is required'),
  brandId: z.coerce.number().nullable().optional(),
  unitId: z.coerce.number().min(1, 'Unit is required'),
  purchasePrice: z.coerce
    .number({ invalid_type_error: 'Purchase price must be a valid number' })
    .min(0, 'Purchase price cannot be negative'),
  sellingPrice: z.coerce
    .number({ invalid_type_error: 'Selling price must be a valid number' })
    .min(0, 'Selling price cannot be negative'),
  taxPercentage: z.coerce
    .number({ invalid_type_error: 'Tax percentage must be a valid number' })
    .min(0, 'Tax percentage cannot be negative')
    .max(100, 'Tax percentage cannot exceed 100%'),
  minimumStock: z.coerce
    .number({ invalid_type_error: 'Minimum stock must be a valid number' })
    .min(0, 'Minimum stock cannot be negative'),
  active: z.boolean(),
  imageUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
});

export type ProductFormValues = z.infer<typeof productSchema>;

interface ProductFormProps {
  initialValues?: Partial<ProductFormValues>;
  onSubmit: (data: ProductFormData) => Promise<void>;
  isSubmitting?: boolean;
  isEdit?: boolean;
}

export const ProductForm: React.FC<ProductFormProps> = ({
  initialValues,
  onSubmit,
  isSubmitting = false,
  isEdit = false,
}) => {
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [isLoadingDropdowns, setIsLoadingDropdowns] = useState<boolean>(true);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      sku: initialValues?.sku || '',
      barcode: initialValues?.barcode || '',
      name: initialValues?.name || '',
      description: initialValues?.description || '',
      categoryId: initialValues?.categoryId || 0,
      brandId: initialValues?.brandId || null,
      unitId: initialValues?.unitId || 0,
      purchasePrice: initialValues?.purchasePrice ?? 0,
      sellingPrice: initialValues?.sellingPrice ?? 0,
      taxPercentage: initialValues?.taxPercentage ?? 18,
      minimumStock: initialValues?.minimumStock ?? 5,
      active: initialValues?.active ?? true,
      imageUrl: initialValues?.imageUrl || '',
    },
  });

  const imageUrl = watch('imageUrl');

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [catsData, brandsData, unitsData] = await Promise.all([
          productService.getCategories(),
          productService.getBrands(),
          productService.getUnits(),
        ]);
        setCategories(catsData);
        setBrands(brandsData);
        setUnits(unitsData);

        // Pre-select defaults if creating new product and none chosen
        if (!initialValues?.categoryId && catsData.length > 0) {
          setValue('categoryId', catsData[0].id);
        }
        if (!initialValues?.unitId && unitsData.length > 0) {
          setValue('unitId', unitsData[0].id);
        }
      } catch (err) {
        console.error('Failed to load category/brand/unit dropdown metadata', err);
      } finally {
        setIsLoadingDropdowns(false);
      }
    };

    fetchMetadata();
  }, [initialValues, setValue]);

  const generateSku = () => {
    const prefix = 'PRD';
    const rand = Math.floor(100000 + Math.random() * 900000);
    setValue('sku', `${prefix}-${rand}`, { shouldValidate: true });
  };

  const handleFormSubmit = async (data: ProductFormValues) => {
    const payload: ProductFormData = {
      ...data,
      barcode: data.barcode?.trim() || undefined,
      description: data.description?.trim() || undefined,
      imageUrl: data.imageUrl?.trim() || undefined,
      brandId: data.brandId ? Number(data.brandId) : null,
      categoryId: Number(data.categoryId),
      unitId: Number(data.unitId),
    };
    await onSubmit(payload);
  };

  if (isLoadingDropdowns) {
    return (
      <div className="py-16">
        <LoadingSpinner message="Loading catalog metadata (categories, brands, units)..." />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-8">
      {/* SECTION 1: Basic Identification */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
        <div>
          <h2 className="text-base font-bold text-slate-800">Basic Information</h2>
          <p className="text-xs text-slate-500">Provide product name, SKU identifiers, and barcodes.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <FormField label="Product Name" required error={errors.name?.message} id="name">
              <input
                id="name"
                type="text"
                {...register('name')}
                placeholder="e.g. Wireless Ergonomic Mouse"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </FormField>
          </div>

          <div>
            <FormField label="SKU" required error={errors.sku?.message} id="sku">
              <div className="relative flex items-center">
                <input
                  id="sku"
                  type="text"
                  {...register('sku')}
                  placeholder="e.g. PRD-82910"
                  className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
                {!isEdit && (
                  <button
                    type="button"
                    onClick={generateSku}
                    title="Auto-generate SKU"
                    className="absolute right-2.5 p-1 text-slate-400 hover:text-indigo-600 transition"
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>
                )}
              </div>
            </FormField>
          </div>

          <div>
            <FormField label="Barcode (UPC / EAN)" error={errors.barcode?.message} id="barcode">
              <input
                id="barcode"
                type="text"
                {...register('barcode')}
                placeholder="e.g. 8901030928172"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </FormField>
          </div>

          <div className="md:col-span-2 lg:col-span-2">
            <FormField label="Description" error={errors.description?.message} id="description">
              <textarea
                id="description"
                rows={3}
                {...register('description')}
                placeholder="Brief specifications, physical attributes, or model details..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition resize-none"
              />
            </FormField>
          </div>
        </div>
      </div>

      {/* SECTION 2: Categorization & Units */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
        <div>
          <h2 className="text-base font-bold text-slate-800">Classification & Measurement</h2>
          <p className="text-xs text-slate-500">Group this product under official taxonomy and unit definitions.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FormField label="Category" required error={errors.categoryId?.message} id="categoryId">
            <select
              id="categoryId"
              {...register('categoryId')}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition cursor-pointer"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Brand" error={errors.brandId?.message} id="brandId">
            <select
              id="brandId"
              {...register('brandId')}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition cursor-pointer"
            >
              <option value="">No Brand / Generic</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Unit of Measurement" required error={errors.unitId?.message} id="unitId">
            <select
              id="unitId"
              {...register('unitId')}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition cursor-pointer"
            >
              <option value="">Select Unit</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.shortName})
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </div>

      {/* SECTION 3: Pricing, Taxation & Inventory Thresholds */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
        <div>
          <h2 className="text-base font-bold text-slate-800">Pricing & Inventory Policy</h2>
          <p className="text-xs text-slate-500">Specify cost price, sale price, GST rate, and low-stock alerts.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <FormField label="Purchase Price (₹)" required error={errors.purchasePrice?.message} id="purchasePrice">
            <input
              id="purchasePrice"
              type="number"
              step="0.01"
              min="0"
              {...register('purchasePrice')}
              placeholder="0.00"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </FormField>

          <FormField label="Selling Price (₹)" required error={errors.sellingPrice?.message} id="sellingPrice">
            <input
              id="sellingPrice"
              type="number"
              step="0.01"
              min="0"
              {...register('sellingPrice')}
              placeholder="0.00"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </FormField>

          <FormField label="Tax / GST (%)" required error={errors.taxPercentage?.message} id="taxPercentage">
            <input
              id="taxPercentage"
              type="number"
              step="0.01"
              min="0"
              max="100"
              {...register('taxPercentage')}
              placeholder="18"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </FormField>

          <FormField label="Minimum Stock Alert" required error={errors.minimumStock?.message} id="minimumStock">
            <input
              id="minimumStock"
              type="number"
              step="1"
              min="0"
              {...register('minimumStock')}
              placeholder="5"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </FormField>
        </div>
      </div>

      {/* SECTION 4: Media & Status */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
        <div>
          <h2 className="text-base font-bold text-slate-800">Media & Active Status</h2>
          <p className="text-xs text-slate-500">Optional product image URL and status flags.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          <div className="md:col-span-2">
            <FormField label="Image URL" error={errors.imageUrl?.message} id="imageUrl">
              <input
                id="imageUrl"
                type="url"
                {...register('imageUrl')}
                placeholder="https://example.com/images/product.jpg"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </FormField>

            <div className="mt-5 flex items-center space-x-3">
              <input
                id="active"
                type="checkbox"
                {...register('active')}
                className="w-4 h-4 text-indigo-600 bg-slate-100 border-slate-300 rounded-sm focus:ring-indigo-500 cursor-pointer"
              />
              <label htmlFor="active" className="text-sm font-medium text-slate-700 cursor-pointer">
                Product is active and available for billing and sales
              </label>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center p-4 bg-slate-50 border border-dashed border-slate-200 rounded-2xl min-h-[140px]">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt="Product preview"
                className="h-28 w-28 object-contain rounded-lg border border-slate-200 bg-white"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <div className="flex flex-col items-center text-slate-400">
                <ImageIcon className="w-8 h-8 mb-1" />
                <span className="text-xs">No image preview</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{isEdit ? 'Save Changes' : 'Create Product'}</span>
        </button>
      </div>
    </form>
  );
};

export default ProductForm;
