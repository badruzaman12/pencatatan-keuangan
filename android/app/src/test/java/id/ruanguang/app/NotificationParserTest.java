package id.ruanguang.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public final class NotificationParserTest {
    private static final long POSTED_AT = 1_764_451_200_000L;

    @Test
    public void parsesIncomingTransferWithoutRetainingNotificationText() {
        NotificationParser.ParsedTransaction result = NotificationParser.parse(
            NotificationParser.BCA_MOBILE_PACKAGE,
            "Dana masuk",
            "Transfer masuk sebesar Rp1.250.000 dari rekening 12345678",
            POSTED_AT
        );

        assertNotNull(result);
        assertEquals("income", result.type);
        assertEquals(1_250_000L, result.amount);
        assertEquals(64, result.id.length());
    }

    @Test
    public void deduplicationIdDoesNotDependOnNotificationContents() {
        NotificationParser.ParsedTransaction first = NotificationParser.parse(
            NotificationParser.BCA_MOBILE_PACKAGE,
            "Transfer masuk",
            "Transfer masuk Rp100.000 dari rekening 11112222",
            POSTED_AT
        );
        NotificationParser.ParsedTransaction second = NotificationParser.parse(
            NotificationParser.BCA_MOBILE_PACKAGE,
            "Transfer masuk",
            "Transfer masuk Rp100.000 dari rekening 99998888",
            POSTED_AT
        );

        assertNotNull(first);
        assertNotNull(second);
        assertEquals(first.id, second.id);
    }

    @Test
    public void parsesDebitNotification() {
        NotificationParser.ParsedTransaction result = NotificationParser.parse(
            NotificationParser.BCA_MOBILE_PACKAGE,
            "Transaksi Debit",
            "Transaksi debit Rp75.500 pada 12.30",
            POSTED_AT
        );

        assertNotNull(result);
        assertEquals("expense", result.type);
        assertEquals(75_500L, result.amount);
    }

    @Test
    public void parsesIndonesianCurrencyWithZeroDecimalCents() {
        NotificationParser.ParsedTransaction result = NotificationParser.parse(
            NotificationParser.BCA_MOBILE_PACKAGE,
            "Transfer masuk",
            "Transfer masuk Rp1.250.000,00",
            POSTED_AT
        );

        assertNotNull(result);
        assertEquals(1_250_000L, result.amount);
    }

    @Test
    public void ignoresFractionalRupiahInsteadOfInflatingItsAmount() {
        assertNull(NotificationParser.parse(
            NotificationParser.BCA_MOBILE_PACKAGE,
            "Transfer masuk",
            "Transfer masuk Rp1.250,50",
            POSTED_AT
        ));
    }

    @Test
    public void parsesEnglishNotificationsFromAnotherSelectedBankApp() {
        NotificationParser.ParsedTransaction incoming = NotificationParser.parse(
            "com.bank.example",
            "Transfer received",
            "Your account received IDR 500,000",
            POSTED_AT
        );
        NotificationParser.ParsedTransaction outgoing = NotificationParser.parse(
            "com.bank.example",
            "Card purchase",
            "Purchase of IDR 25,000",
            POSTED_AT + 1
        );

        assertNotNull(incoming);
        assertEquals("income", incoming.type);
        assertEquals(500_000L, incoming.amount);
        assertNotNull(outgoing);
        assertEquals("expense", outgoing.type);
        assertEquals(25_000L, outgoing.amount);
    }

    @Test
    public void ignoresOneTimePasscodesEvenWhenTheyContainAnAmount() {
        assertNull(NotificationParser.parse(
            NotificationParser.BCA_MOBILE_PACKAGE,
            "Kode OTP",
            "OTP Rp123456 jangan berikan kepada siapa pun",
            POSTED_AT
        ));
    }

    @Test
    public void ignoresMessagesWithoutAnUnambiguousTransactionDirection() {
        assertNull(NotificationParser.parse(
            NotificationParser.BCA_MOBILE_PACKAGE,
            "Informasi transaksi",
            "Rp50.000",
            POSTED_AT
        ));
        assertNull(NotificationParser.parse(
            NotificationParser.BCA_MOBILE_PACKAGE,
            "Kredit dan debit",
            "Transfer masuk Rp100.000 lalu pembayaran Rp10.000",
            POSTED_AT
        ));
    }
}
