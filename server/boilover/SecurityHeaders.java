package boilover;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Adds headers to every answer that tell the browser what our page may never do. */
@Component
class SecurityHeaders extends OncePerRequestFilter {
    /**
     * Only our own files may run, so text from a player could never become a script.
     * No other website may show the game inside its own page. ws: and wss: are for the game connection,
     * because older iPhones do not count it as 'self'.
     */
    private static final String CONTENT_POLICY =
        "default-src 'self'; connect-src 'self' ws: wss:; img-src 'self' data:; object-src 'none'; "
            + "base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

    private static final String ONE_YEAR_OF_HTTPS = "max-age=31536000";   // browsers ignore it on http://localhost

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
        throws ServletException, IOException {
        response.setHeader("Content-Security-Policy", CONTENT_POLICY);
        response.setHeader("Strict-Transport-Security", ONE_YEAR_OF_HTTPS);
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("Referrer-Policy", "same-origin");   // the address of the page is an invite
        response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
        chain.doFilter(request, response);
    }
}
