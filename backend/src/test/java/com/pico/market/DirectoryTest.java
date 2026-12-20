package com.pico.market;

import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import static org.junit.jupiter.api.Assertions.*;
import static com.pico.market.DirectorySync.*;

@SpringBootTest
@EnabledIfEnvironmentVariable(named="PICO_TEST_DB",matches="true")
@Transactional
class DirectoryTest {
    @Autowired Directory directory;

    @Test void truncatedDownloadCannotReplaceDirectory() {
        assertThrows(IllegalArgumentException.class,()->parse("Nasdaq Traded|Symbol"));
        assertEquals("META",directory.search("Facebook",1,"Stock").items().getFirst().symbol());
    }

    @Test void syncRetainsAliasesAndHandlesRenamesAndRemovals() {
        var rows=new ArrayList<Listing>();
        rows.add(new Listing("META","Meta Platforms","Nasdaq","Stock"));
        for(int i=0;i<60;i++) rows.add(new Listing("TEST"+i,"Example "+i,"NYSE","ETF"));
        var now=Instant.parse("2030-01-01T00:00:00Z");
        directory.replace(new Snapshot(now,rows));
        assertEquals(25,directory.search("",2,"ETF").items().size());
        assertEquals("META",directory.search("Instagram",1,"").items().getFirst().symbol());
        rows.removeLast();
        rows.set(1,new Listing("TEST0","Example renamed","NYSE","ETF"));
        directory.replace(new Snapshot(now.plusSeconds(60),rows));
        assertEquals(59,directory.search("",1,"ETF").total());
        assertEquals("Example renamed",directory.find("TEST0").name());
        assertEquals(0,directory.search("TEST59",1,"").total());
        assertThrows(IllegalArgumentException.class,()->directory.replace(new Snapshot(now.plusSeconds(90),List.of())));
    }
}
