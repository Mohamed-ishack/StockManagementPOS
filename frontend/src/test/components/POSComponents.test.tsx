import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ProductCard from '../../pages/pos/ProductCard';
import { CartItem, type POSCartItem } from '../../pages/pos/CartItem';
import { CartSummary } from '../../pages/pos/CartSummary';
import { PaymentSelector } from '../../pages/pos/PaymentSelector';
import { Cart } from '../../pages/pos/Cart';
import { SaleSuccessModal } from '../../pages/pos/SaleSuccessModal';
import type { Product, SaleResponse } from '../../types';

describe('POS Components Suite', () => {
  const sampleProduct: Product = {
    id: 1,
    name: 'Wireless HeadPhone',
    sku: 'WHP-001',
    barcode: '8901234567890',
    categoryId: 1,
    categoryName: 'Electronics',
    unitId: 1,
    unitShortName: 'pcs',
    purchasePrice: 1200,
    sellingPrice: 1999,
    currentStock: 10,
    minimumStock: 3,
    taxPercentage: 18,
    active: true,
  };

  const sampleCartItem: POSCartItem = {
    productId: 1,
    productName: 'Wireless HeadPhone',
    sku: 'WHP-001',
    sellingPrice: 1999,
    availableStock: 10,
    quantity: 2,
    discount: 0,
    taxPercentage: 18,
  };

  describe('ProductCard Component', () => {
    it('renders product details and price accurately', () => {
      const handleAddToCart = vi.fn();
      render(
        <ProductCard
          product={sampleProduct}
          onAddToCart={handleAddToCart}
          cartQuantity={0}
        />
      );

      expect(screen.getByText('Wireless HeadPhone')).toBeInTheDocument();
      expect(screen.getByText('WHP-001')).toBeInTheDocument();
      expect(screen.getByText(/10\s*pcs/)).toBeInTheDocument();
    });

    it('triggers onAddToCart when clicked with available stock', () => {
      const handleAddToCart = vi.fn();
      render(
        <ProductCard
          product={sampleProduct}
          onAddToCart={handleAddToCart}
          cartQuantity={0}
        />
      );

      const card = screen.getByText('Wireless HeadPhone').closest('div');
      if (card) fireEvent.click(card);
      expect(handleAddToCart).toHaveBeenCalledWith(sampleProduct);
    });

    it('disables add button when product is out of stock', () => {
      const outOfStockProduct: Product = {
        ...sampleProduct,
        currentStock: 0,
      };
      const handleAddToCart = vi.fn();
      render(
        <ProductCard
          product={outOfStockProduct}
          onAddToCart={handleAddToCart}
          cartQuantity={0}
        />
      );

      expect(screen.getByText('OUT OF STOCK')).toBeInTheDocument();
      const btn = screen.getByRole('button', { name: /Out of Stock/i });
      expect(btn).toBeDisabled();

      fireEvent.click(btn);
      expect(handleAddToCart).not.toHaveBeenCalled();
    });

    it('displays Max Stock when cart quantity matches available stock', () => {
      const handleAddToCart = vi.fn();
      render(
        <ProductCard
          product={sampleProduct}
          onAddToCart={handleAddToCart}
          cartQuantity={10}
        />
      );

      expect(screen.getByText('Max Stock')).toBeInTheDocument();
    });
  });

  describe('CartItem Component', () => {
    it('renders item name, price, and calculates line total', () => {
      const handleUpdateQty = vi.fn();
      const handleRemove = vi.fn();

      render(
        <CartItem
          item={sampleCartItem}
          onUpdateQuantity={handleUpdateQty}
          onRemoveItem={handleRemove}
        />
      );

      expect(screen.getByText('Wireless HeadPhone')).toBeInTheDocument();
      expect(screen.getByText('WHP-001')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('₹3,998.00')).toBeInTheDocument();
    });

    it('increments quantity when plus button is clicked', () => {
      const handleUpdateQty = vi.fn();
      const handleRemove = vi.fn();

      render(
        <CartItem
          item={sampleCartItem}
          onUpdateQuantity={handleUpdateQty}
          onRemoveItem={handleRemove}
        />
      );

      const plusBtn = screen.getByRole('button', { name: /Increase quantity/i });
      fireEvent.click(plusBtn);
      expect(handleUpdateQty).toHaveBeenCalledWith(1, 3);
    });

    it('decrements quantity when minus button is clicked', () => {
      const handleUpdateQty = vi.fn();
      const handleRemove = vi.fn();

      render(
        <CartItem
          item={sampleCartItem}
          onUpdateQuantity={handleUpdateQty}
          onRemoveItem={handleRemove}
        />
      );

      const minusBtn = screen.getByRole('button', { name: /Decrease quantity/i });
      fireEvent.click(minusBtn);
      expect(handleUpdateQty).toHaveBeenCalledWith(1, 1);
    });

    it('calls onRemoveItem when delete button is clicked', () => {
      const handleUpdateQty = vi.fn();
      const handleRemove = vi.fn();

      render(
        <CartItem
          item={sampleCartItem}
          onUpdateQuantity={handleUpdateQty}
          onRemoveItem={handleRemove}
        />
      );

      const removeBtn = screen.getByRole('button', { name: /Remove Wireless HeadPhone/i });
      fireEvent.click(removeBtn);
      expect(handleRemove).toHaveBeenCalledWith(1);
    });
  });

  describe('CartSummary Component', () => {
    it('displays subtotal and grand total correctly', () => {
      const handleDiscountChange = vi.fn();
      render(
        <CartSummary
          subtotal={3998}
          discount={198}
          onDiscountChange={handleDiscountChange}
          taxAmount={0}
          grandTotal={3800}
        />
      );

      expect(screen.getByText('Subtotal')).toBeInTheDocument();
      expect(screen.getByText('Edit Discount')).toBeInTheDocument();
      expect(screen.getByText(/3,800/)).toBeInTheDocument();
    });
  });

  describe('PaymentSelector Component', () => {
    it('renders CASH, UPI, and CARD options', () => {
      const handleMethod = vi.fn();
      const handleCash = vi.fn();
      const handleRef = vi.fn();

      render(
        <PaymentSelector
          paymentMethod="CASH"
          onPaymentMethodChange={handleMethod}
          grandTotal={1000}
          cashReceived="1000"
          onCashReceivedChange={handleCash}
          transactionReference=""
          onTransactionReferenceChange={handleRef}
        />
      );

      expect(screen.getByText('CASH')).toBeInTheDocument();
      expect(screen.getByText('GPay / UPI')).toBeInTheDocument();
      expect(screen.getByText('CARD')).toBeInTheDocument();
    });

    it('calculates change return correctly when cash received exceeds total', () => {
      const handleMethod = vi.fn();
      const handleCash = vi.fn();
      const handleRef = vi.fn();

      render(
        <PaymentSelector
          paymentMethod="CASH"
          onPaymentMethodChange={handleMethod}
          grandTotal={800}
          cashReceived="1000"
          onCashReceivedChange={handleCash}
          transactionReference=""
          onTransactionReferenceChange={handleRef}
        />
      );

      expect(screen.getByText('Change Due:')).toBeInTheDocument();
      expect(screen.getByText('₹200.00')).toBeInTheDocument();
    });

    it('warns when cash received is insufficient', () => {
      const handleMethod = vi.fn();
      const handleCash = vi.fn();
      const handleRef = vi.fn();

      render(
        <PaymentSelector
          paymentMethod="CASH"
          onPaymentMethodChange={handleMethod}
          grandTotal={1000}
          cashReceived="500"
          onCashReceivedChange={handleCash}
          transactionReference=""
          onTransactionReferenceChange={handleRef}
        />
      );

      expect(screen.getByText(/Received amount is less than total amount/i)).toBeInTheDocument();
    });
  });

  describe('Cart Component', () => {
    it('renders empty cart message when items array is empty', () => {
      render(
        <Cart
          items={[]}
          onUpdateQuantity={vi.fn()}
          onRemoveItem={vi.fn()}
          onClearCart={vi.fn()}
          discount={0}
          onDiscountChange={vi.fn()}
          paymentMethod="CASH"
          onPaymentMethodChange={vi.fn()}
          cashReceived=""
          onCashReceivedChange={vi.fn()}
          transactionReference=""
          onTransactionReferenceChange={vi.fn()}
          onSubmitSale={vi.fn()}
          isSubmitting={false}
        />
      );

      expect(screen.getByText('Order is Empty')).toBeInTheDocument();
      expect(screen.queryByText('COMPLETE SALE')).not.toBeInTheDocument();
    });

    it('renders checkout button when cart contains items and triggers submit', () => {
      const handleSubmit = vi.fn();

      render(
        <Cart
          items={[sampleCartItem]}
          onUpdateQuantity={vi.fn()}
          onRemoveItem={vi.fn()}
          onClearCart={vi.fn()}
          discount={0}
          onDiscountChange={vi.fn()}
          paymentMethod="CASH"
          onPaymentMethodChange={vi.fn()}
          cashReceived="5000"
          onCashReceivedChange={vi.fn()}
          transactionReference=""
          onTransactionReferenceChange={vi.fn()}
          onSubmitSale={handleSubmit}
          isSubmitting={false}
        />
      );

      const submitBtn = screen.getByRole('button', { name: /COMPLETE SALE/i });
      expect(submitBtn).not.toBeDisabled();

      fireEvent.click(submitBtn);
      expect(handleSubmit).toHaveBeenCalled();
    });
  });

  describe('SaleSuccessModal Component', () => {
    const sampleSaleResponse: SaleResponse = {
      id: 101,
      invoiceNumber: 'INV-POS-20261014-0001',
      customerId: 1,
      customerName: 'Walk-in Customer',
      customerPhone: '0000000000',
      saleDate: '2026-10-14',
      subtotal: 1999,
      discount: 0,
      taxAmount: 0,
      grandTotal: 1999,
      paidAmount: 2000,
      dueAmount: 0,
      paymentStatus: 'PAID',
      status: 'COMPLETED',
      items: [
        {
          id: 1,
          productId: 1,
          productSku: 'WHP-001',
          productName: 'Wireless HeadPhone',
          quantity: 1,
          sellingPrice: 1999,
          taxPercentage: 0,
          discount: 0,
          total: 1999,
        },
      ],
      createdAt: '2026-10-14T12:00:00',
    };

    it('renders completed invoice number, customer, and action buttons', () => {
      const handleNewSale = vi.fn();
      const handleViewReceipt = vi.fn();
      const handlePrintReceipt = vi.fn();

      render(
        <SaleSuccessModal
          sale={sampleSaleResponse}
          cashReceived={2000}
          changeAmount={1}
          paymentMethod="CASH"
          onNewSale={handleNewSale}
          onViewReceipt={handleViewReceipt}
          onPrintReceipt={handlePrintReceipt}
        />
      );

      expect(screen.getByText('Sale Completed!')).toBeInTheDocument();
      expect(screen.getByText('INV-POS-20261014-0001')).toBeInTheDocument();
      expect(screen.getByText('Walk-in Customer')).toBeInTheDocument();
      expect(screen.getByText('Change to Return')).toBeInTheDocument();
      expect(screen.getByText(/START NEW SALE/i)).toBeInTheDocument();
      expect(screen.getByText('Print Receipt')).toBeInTheDocument();
      expect(screen.getByText('View Receipt')).toBeInTheDocument();

      fireEvent.click(screen.getByText(/START NEW SALE/i));
      expect(handleNewSale).toHaveBeenCalled();
    });
  });
});
