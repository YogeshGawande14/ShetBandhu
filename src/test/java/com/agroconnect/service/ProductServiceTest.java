package com.agroconnect.service;

import com.agroconnect.api.mapper.AgroMapper;
import com.agroconnect.repository.KendraRepository;
import com.agroconnect.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

class ProductServiceTest {
    @Test
    void rejectsUnsupportedCategoryAsClientInput() {
        ProductRepository products = mock(ProductRepository.class);
        KendraRepository shops = mock(KendraRepository.class);
        ProductService service = new ProductService(products, shops, mock(AgroMapper.class));

        assertThrows(BadRequestException.class, () -> service.list(null, "unknown", PageRequest.of(0, 10)));
        verifyNoInteractions(products);
    }
}
