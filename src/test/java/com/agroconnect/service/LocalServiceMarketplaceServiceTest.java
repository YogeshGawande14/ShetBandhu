package com.agroconnect.service;

import com.agroconnect.api.dto.ApiDtos.LocalServiceSearchRequest;
import com.agroconnect.domain.LocalServiceListing;
import com.agroconnect.domain.User;
import com.agroconnect.repository.LocalServiceContactThreadRepository;
import com.agroconnect.repository.LocalServiceListingRepository;
import com.agroconnect.repository.LocalServiceMessageRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LocalServiceMarketplaceServiceTest {
    @Mock private LocalServiceListingRepository listings;
    @Mock private LocalServiceContactThreadRepository threads;
    @Mock private LocalServiceMessageRepository messages;
    @InjectMocks private LocalServiceMarketplaceService service;

    @Test
    void districtOnlySearchIsAcceptedWhenNoListingsMatch() {
        when(listings.findByActiveTrueOrderByCreatedAtDesc()).thenReturn(List.of());

        var result = service.search(new LocalServiceSearchRequest(null, null, null, null, "Akola", "ALL"));

        assertTrue(result.isEmpty());
        verify(listings).findByActiveTrueOrderByCreatedAtDesc();
    }

    @Test
    void locationSearchSkipsLegacyListingsWithoutCoordinates() {
        LocalServiceListing legacy = new LocalServiceListing();
        legacy.setActive(true);
        when(listings.findByActiveTrueOrderByCreatedAtDesc()).thenReturn(List.of(legacy));

        var result = service.search(new LocalServiceSearchRequest(
                java.math.BigDecimal.valueOf(20), java.math.BigDecimal.valueOf(77), null, null, null, "ALL"));

        assertEquals(0, result.size());
    }

    @Test
    void villageAndDistrictFiltersMustReferToTheSameArea() {
        LocalServiceListing listing = new LocalServiceListing();
        listing.setActive(true);
        listing.setVillage("Dhanora");
        listing.setTaluka("Murtizapur");
        listing.setDistrict("Akola");
        listing.setOwner(new User());
        when(listings.findByActiveTrueOrderByCreatedAtDesc()).thenReturn(List.of(listing));

        var result = service.search(new LocalServiceSearchRequest(null, null, "Dhanora", null, "Pune", "ALL"));

        assertEquals(0, result.size());
    }

    @Test
    void terminalServiceRequestCannotBeAcceptedAgain() {
        var provider = new User();
        provider.setId(java.util.UUID.randomUUID());
        var thread = new com.agroconnect.domain.LocalServiceContactThread();
        thread.setProvider(provider);
        thread.setStatus("REJECTED");
        var threadId = java.util.UUID.randomUUID();
        when(threads.findById(threadId)).thenReturn(java.util.Optional.of(thread));

        assertThrows(BadRequestException.class, () -> service.status(provider, threadId,
                new com.agroconnect.api.dto.ApiDtos.LocalServiceStatusRequest("ACCEPTED")));

        verify(threads).findById(threadId);
        verifyNoMoreInteractions(threads);
    }
}
