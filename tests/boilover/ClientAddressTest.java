package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class ClientAddressTest {
    @Test
    void believesCloudflareBeforeTheConnection() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("10.0.0.1");
        assertEquals("10.0.0.1", ClientAddress.of(request));
        request.addHeader("CF-Connecting-IP", "203.0.113.7");
        assertEquals("203.0.113.7", ClientAddress.of(request));
    }

    @Test
    void oneHomeWithManyAddressesCountsOnce() {
        String first = ClientAddress.withoutDevicePart("2001:db8:1:2::1");
        assertEquals(first, ClientAddress.withoutDevicePart("2001:db8:1:2:aaaa:bbbb:cccc:dddd"));
        assertNotEquals(first, ClientAddress.withoutDevicePart("2001:db8:1:3::1"));
    }

    @Test
    void aFalseAddressDoesNotBreakAnything() {
        assertEquals("not:an:address", ClientAddress.withoutDevicePart("not:an:address"));
    }
}
