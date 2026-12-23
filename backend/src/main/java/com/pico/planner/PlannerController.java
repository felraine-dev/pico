package com.pico.planner;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static java.math.RoundingMode.*;

@RestController
@RequestMapping("/api/planner")
class PlannerController {
    record Scenario(
        @Positive @Digits(integer=9,fraction=6) BigDecimal shares,
        @Positive @Digits(integer=12,fraction=2) BigDecimal budget,
        @NotNull @Positive @Digits(integer=10,fraction=6) BigDecimal entry,
        @PositiveOrZero @Digits(integer=10,fraction=6) BigDecimal exit,
        @NotNull @PositiveOrZero @Digits(integer=10,fraction=2) BigDecimal buyFee,
        @NotNull @PositiveOrZero @Digits(integer=10,fraction=2) BigDecimal sellFee,
        @NotNull @PositiveOrZero @Digits(integer=9,fraction=6) BigDecimal held,
        @NotNull @PositiveOrZero @Digits(integer=20,fraction=2) BigDecimal basis) {}

    record Estimate(BigDecimal shares, BigDecimal cost, BigDecimal remaining,
                    BigDecimal totalShares, BigDecimal totalBasis, BigDecimal average,
                    BigDecimal proceeds, BigDecimal profit, BigDecimal percent) {}

    @PostMapping
    Estimate estimate(@Valid @RequestBody Scenario s) {
        if ((s.shares == null) == (s.budget == null) || (s.held.signum() == 0 && s.basis.signum() != 0)
                || (s.exit == null && s.sellFee.signum() != 0))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var shares = s.budget == null ? s.shares : s.budget.subtract(s.buyFee).divide(s.entry,6,DOWN);
        var gross = shares.multiply(s.entry).setScale(2,HALF_EVEN);
        if (gross.signum() <= 0 || shares.compareTo(new BigDecimal("1000000000")) >= 0)
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY);
        var cost = gross.add(s.buyFee);
        var basis = s.basis.add(cost);
        var total = s.held.add(shares);
        var proceeds = s.exit == null ? null : total.multiply(s.exit).setScale(2,HALF_EVEN).subtract(s.sellFee);
        var profit = proceeds == null ? null : proceeds.subtract(basis);
        return new Estimate(shares,cost,s.budget == null ? null : s.budget.subtract(cost),total,basis,
            basis.divide(total,6,HALF_EVEN),proceeds,profit,
            profit == null ? null : profit.movePointRight(2).divide(basis,2,HALF_EVEN));
    }
}
