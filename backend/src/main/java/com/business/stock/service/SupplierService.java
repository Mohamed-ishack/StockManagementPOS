package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.dto.SupplierDTO;
import com.business.stock.entity.Purchase;
import com.business.stock.entity.PurchaseReturn;
import com.business.stock.entity.Supplier;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.mapper.PartnerMapper;
import com.business.stock.repository.PaymentRepository;
import com.business.stock.repository.PurchaseRepository;
import com.business.stock.repository.PurchaseReturnRepository;
import com.business.stock.repository.StockMovementRepository;
import com.business.stock.repository.SupplierRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Slf4j
@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final PurchaseRepository purchaseRepository;
    private final PurchaseReturnRepository purchaseReturnRepository;
    private final PaymentRepository paymentRepository;
    private final StockMovementRepository stockMovementRepository;
    private final PartnerMapper mapper;
    private final AuditLogService auditLogService;

    public SupplierService(SupplierRepository supplierRepository,
                           PurchaseRepository purchaseRepository,
                           PurchaseReturnRepository purchaseReturnRepository,
                           PaymentRepository paymentRepository,
                           StockMovementRepository stockMovementRepository,
                           PartnerMapper mapper,
                           AuditLogService auditLogService) {
        this.supplierRepository = supplierRepository;
        this.purchaseRepository = purchaseRepository;
        this.purchaseReturnRepository = purchaseReturnRepository;
        this.paymentRepository = paymentRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.mapper = mapper;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public SupplierDTO.Response createSupplier(SupplierDTO.CreateRequest request) {
        log.info("Creating supplier with phone: {}", request.getPhone());
        if (supplierRepository.existsByPhone(request.getPhone().trim())) {
            throw new DuplicateResourceException("Supplier", "phone", request.getPhone());
        }
        if (request.getGstNumber() != null && !request.getGstNumber().isBlank()) {
            if (supplierRepository.existsByGstNumber(request.getGstNumber().trim())) {
                throw new DuplicateResourceException("Supplier", "gstNumber", request.getGstNumber());
            }
        }

        Supplier supplier = mapper.toSupplierEntity(request);
        Supplier saved = supplierRepository.save(supplier);
        return mapper.toSupplierResponse(saved, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, saved.getOpeningBalance(), 0L);
    }

    @Transactional
    public SupplierDTO.Response updateSupplier(Long id, SupplierDTO.UpdateRequest request) {
        log.info("Updating supplier id: {}", id);
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier", "id", id));

        if (!supplier.getPhone().equalsIgnoreCase(request.getPhone().trim())) {
            if (supplierRepository.existsByPhone(request.getPhone().trim())) {
                throw new DuplicateResourceException("Supplier", "phone", request.getPhone());
            }
        }

        if (request.getGstNumber() != null && !request.getGstNumber().isBlank()) {
            if (supplier.getGstNumber() == null || !supplier.getGstNumber().equalsIgnoreCase(request.getGstNumber().trim())) {
                if (supplierRepository.existsByGstNumber(request.getGstNumber().trim())) {
                    throw new DuplicateResourceException("Supplier", "gstNumber", request.getGstNumber());
                }
            }
        }

        mapper.updateSupplierEntity(supplier, request);
        Supplier updated = supplierRepository.save(supplier);
        return buildSupplierResponse(updated);
    }

    @Transactional(readOnly = true)
    public SupplierDTO.Response getSupplierById(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier", "id", id));
        return buildSupplierResponse(supplier);
    }

    @Transactional(readOnly = true)
    public Page<SupplierDTO.Response> getSuppliers(String search, Boolean active, Pageable pageable) {
        Page<Supplier> page = supplierRepository.searchSuppliers(search, active, pageable);
        return page.map(this::buildSupplierResponse);
    }

    @Transactional(readOnly = true)
    public Page<PurchaseDto.Response> getPurchaseHistory(Long supplierId, Pageable pageable) {
        if (!supplierRepository.existsById(supplierId)) {
            throw new ResourceNotFoundException("Supplier", "id", supplierId);
        }
        Page<Purchase> purchases = purchaseRepository.findBySupplierId(supplierId, pageable);
        return purchases.map(this::toPurchaseResponse);
    }

    @Transactional
    public SupplierDTO.Response toggleActive(Long id, boolean active) {
        log.info("Setting active={} for supplier id: {}", active, id);
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier", "id", id));

        supplier.setActive(active);
        Supplier saved = supplierRepository.save(supplier);
        return buildSupplierResponse(saved);
    }

    @Transactional
    public void deleteSupplier(Long id, boolean force) {
        log.info("Request to permanently delete supplier id: {}, force: {}", id, force);

        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier", "id", id));

        long purchaseCount = supplierRepository.countPurchasesBySupplierId(id);
        long returnCount = supplierRepository.countReturnsBySupplierId(id);
        long paymentCount = supplierRepository.countPaymentsBySupplierId(id);
        long totalTransactions = purchaseCount + returnCount + paymentCount;

        if (totalTransactions > 0 && !force) {
            String details = String.format("%d purchase order(s), %d purchase return(s), %d payment transaction(s)", purchaseCount, returnCount, paymentCount);
            throw new BusinessRuleException(String.format(
                    "Supplier '%s' has transaction history (%s). Confirm force deletion to permanently delete this supplier and all associated transaction records, or deactivate the account instead.",
                    supplier.getName(), details
            ));
        }

        if (totalTransactions > 0) {
            // 1. Delete associated purchase returns and their stock movements
            List<PurchaseReturn> returns = purchaseReturnRepository.findBySupplierId(id);
            List<Long> returnIds = returns.stream().map(PurchaseReturn::getId).toList();
            if (!returnIds.isEmpty()) {
                log.info("Deleting stock movements for {} purchase returns of supplier id {}", returnIds.size(), id);
                stockMovementRepository.deleteMovementsForPurchaseReturnIds(returnIds);
                log.info("Deleting {} purchase returns for supplier id {}", returns.size(), id);
                purchaseReturnRepository.deleteAll(returns);
                purchaseReturnRepository.flush();
            }

            // 2. Delete purchases, payments, and stock movements
            List<Purchase> purchases = purchaseRepository.findBySupplierId(id);
            List<Long> purchaseIds = purchases.stream().map(Purchase::getId).toList();
            if (!purchaseIds.isEmpty()) {
                log.info("Deleting payments for {} purchases of supplier id {}", purchaseIds.size(), id);
                paymentRepository.deletePurchasePayments(purchaseIds);

                List<PurchaseReturn> orphanedReturns = purchaseReturnRepository.findByPurchaseIdIn(purchaseIds);
                if (!orphanedReturns.isEmpty()) {
                    List<Long> orphanedReturnIds = orphanedReturns.stream().map(PurchaseReturn::getId).toList();
                    stockMovementRepository.deleteMovementsForPurchaseReturnIds(orphanedReturnIds);
                    purchaseReturnRepository.deleteAll(orphanedReturns);
                    purchaseReturnRepository.flush();
                }

                log.info("Deleting stock movements for {} purchases of supplier id {}", purchaseIds.size(), id);
                stockMovementRepository.deleteMovementsForPurchaseIds(purchaseIds);

                log.info("Deleting {} purchases for supplier id {}", purchases.size(), id);
                purchaseRepository.deleteAll(purchases);
                purchaseRepository.flush();
            }

            // 3. Delete direct supplier balance payments
            log.info("Deleting supplier balance payments for supplier id {}", id);
            paymentRepository.deleteSupplierBalancePayments(id);
            paymentRepository.flush();
        }

        log.info("Permanently deleting supplier id: {}", id);
        supplierRepository.delete(supplier);
        supplierRepository.flush();

        auditLogService.log(AuditAction.DELETE, "SUPPLIER", supplier.getId(), supplier.getName(),
                totalTransactions > 0 ? "Supplier and all associated records permanently force deleted" : "Supplier permanently deleted");
    }

    @Transactional
    public SupplierDTO.Response deactivateOrDeleteSupplier(Long id) {
        log.info("Request to delete or deactivate supplier id: {}", id);
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier", "id", id));

        long purchaseCount = supplierRepository.countPurchasesBySupplierId(id);

        if (purchaseCount > 0) {
            log.info("Supplier id {} has historical purchases ({}). Soft deactivating.", id, purchaseCount);
            supplier.setActive(false);
            Supplier saved = supplierRepository.save(supplier);
            auditLogService.log(AuditAction.DELETE, "SUPPLIER", saved.getId(), "active=true", "active=false (soft deleted)");
            return buildSupplierResponse(saved);
        } else {
            log.info("Supplier id {} has no purchases. Deleting permanently.", id);
            deleteSupplier(id, false);
            return mapper.toSupplierResponse(supplier, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, 0L);
        }
    }

    public SupplierDTO.Response buildSupplierResponse(Supplier supplier) {
        Long id = supplier.getId();
        BigDecimal totalPurchases = supplierRepository.calculateTotalPurchases(id);
        BigDecimal totalPaid = supplierRepository.calculateTotalPayments(id);
        BigDecimal totalReturns = supplierRepository.calculateTotalReturns(id);
        long purchaseCount = supplierRepository.countPurchasesBySupplierId(id);

        // Financial Ledger Strategy:
        // Outstanding Balance = Opening Balance + Total Purchases - Total Paid - Total Returns
        BigDecimal currentBalance = supplier.getOpeningBalance()
                .add(totalPurchases)
                .subtract(totalPaid)
                .subtract(totalReturns);

        return mapper.toSupplierResponse(supplier, totalPurchases, totalPaid, totalReturns, currentBalance, purchaseCount);
    }

    private PurchaseDto.Response toPurchaseResponse(Purchase p) {
        List<PurchaseDto.ItemResponse> items = p.getItems().stream().map(item ->
                PurchaseDto.ItemResponse.builder()
                        .id(item.getId())
                        .productId(item.getProduct().getId())
                        .productSku(item.getProduct().getSku())
                        .productName(item.getProduct().getName())
                        .quantity(item.getQuantity())
                        .purchasePrice(item.getPurchasePrice())
                        .taxPercentage(item.getTaxPercentage())
                        .discount(item.getDiscount())
                        .total(item.getTotal())
                        .build()
        ).toList();

        return PurchaseDto.Response.builder()
                .id(p.getId())
                .invoiceNumber(p.getInvoiceNumber())
                .supplierId(p.getSupplier().getId())
                .supplierName(p.getSupplier().getName())
                .purchaseDate(p.getPurchaseDate())
                .subtotal(p.getSubtotal())
                .discount(p.getDiscount())
                .taxAmount(p.getTaxAmount())
                .grandTotal(p.getGrandTotal())
                .paymentStatus(p.getPaymentStatus())
                .status(p.getStatus())
                .items(items)
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }
}
