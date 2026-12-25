package com.agroconnect.service;

import com.agroconnect.api.dto.ApiDtos.FarmerRequestReply;
import com.agroconnect.repository.FarmerProductRequestRepository;
import com.agroconnect.repository.FarmerProductRequestResponseRepository;
import com.agroconnect.repository.KendraRepository;
import com.agroconnect.repository.UserRepository;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

class FarmerRequestServiceTest {
    @Test
    void availableReplyMustIncludePrice() {
        var requests = mock(FarmerProductRequestRepository.class);
        var responses = mock(FarmerProductRequestResponseRepository.class);
        var users = mock(UserRepository.class);
        var kendras = mock(KendraRepository.class);
        var service = new FarmerRequestService(requests, responses, users, kendras);

        assertThrows(BadRequestException.class, () -> service.reply(java.util.UUID.randomUUID(),
                new FarmerRequestReply(java.util.UUID.randomUUID(), true, null, "Today", "Available"),
                java.util.UUID.randomUUID()));

        verifyNoInteractions(requests, responses, users, kendras);
    }
}
