package com.pico;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties={"PICO_PROXY_KEY="+FreeHostingTest.KEY,"FRONTEND_ORIGIN=https://pico.example"})
@AutoConfigureMockMvc
@ActiveProfiles({"prod","free"})
@EnabledIfEnvironmentVariable(named="PICO_TEST_DB", matches="true")
class FreeHostingTest {
    static final String KEY = "disposable-test-only-connector-value";
    @Autowired MockMvc api;

    @Test void onlyProxyRequestsReachAuthentication() throws Exception {
        api.perform(get("/api/users/me")).andExpect(status().isForbidden());
        api.perform(get("/api/users/me").header("X-Pico-Client","192.0.2.1")
            .header("X-Pico-Proxy",KEY)).andExpect(status().isUnauthorized());
    }
}
