package boilover;

import jakarta.servlet.http.HttpServletRequest;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.Arrays;
import java.util.HexFormat;

/** Finds out which home or company a request comes from, so that one of them cannot use up the server. */
final class ClientAddress {
    /**
     * Cloudflare stands in front of our hosting company, and it always writes this header itself.
     * We do not use X-Forwarded-For when we can avoid it, because a visitor can put a false address in front.
     */
    private static final String CLOUDFLARE_HEADER = "CF-Connecting-IP";

    private static final int HOME_NETWORK_BYTES = 8;

    private ClientAddress() {}

    static String of(HttpServletRequest request) {
        String fromCloudflare = request.getHeader(CLOUDFLARE_HEADER);
        return withoutDevicePart(fromCloudflare == null ? request.getRemoteAddr() : fromCloudflare.strip());
    }

    /**
     * One home has a huge number of IPv6 addresses, but they all start with the same 8 bytes.
     * An IPv4 address stays as it is.
     */
    static String withoutDevicePart(String address) {
        if (!address.contains(":")) return address;
        try {
            // Java never asks the internet about a text with a colon. It only reads it.
            InetAddress parsed = InetAddress.getByName(address);
            if (!(parsed instanceof Inet6Address)) return parsed.getHostAddress();
            return HexFormat.of().formatHex(Arrays.copyOf(parsed.getAddress(), HOME_NETWORK_BYTES));
        } catch (UnknownHostException e) {
            return address;   // not a real address, so count it as it is
        }
    }
}
