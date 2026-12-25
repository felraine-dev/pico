package com.pico.security;

import com.pico.security.SecurityConfig.ProductionPolicy;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ProductionPolicyTest {
    @Test void productionRequiresASingleSecureOrigin() {
        for (String origin : new String[]{"http://pico.example","https://pico.example/path",
                "https://user@pico.example","https://*.example","https://pico.example?x"})
            assertThrows(IllegalStateException.class, () -> new ProductionPolicy(origin,true,false,false));
        assertDoesNotThrow(() -> new ProductionPolicy("https://pico.example:8443",true,false,false));
    }

    @Test void productionRejectsDevOverrides() {
        String origin = "https://pico.example";
        assertThrows(IllegalStateException.class, () -> new ProductionPolicy(origin,false,false,false));
        assertThrows(IllegalStateException.class, () -> new ProductionPolicy(origin,true,true,false));
        assertThrows(IllegalStateException.class, () -> new ProductionPolicy(origin,true,false,true));
    }
}
