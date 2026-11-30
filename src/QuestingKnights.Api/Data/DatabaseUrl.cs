using Npgsql;

namespace QuestingKnights.Api.Data;

public static class DatabaseUrl
{
    private const int DefaultPostgresPort = 5432;

    /// <summary>The user info is "user:password", so it has two parts.</summary>
    private const int UserInfoParts = 2;

    /// <summary>
    /// Railway gives us DATABASE_URL like postgresql://user:pass@host:5432/db.
    /// Npgsql wants a key=value connection string, so convert when needed.
    /// </summary>
    public static string ToConnectionString(string value)
    {
        if (!value.StartsWith("postgres://") && !value.StartsWith("postgresql://"))

            return value;

        var databaseUri = new Uri(value);
        var userInfo = databaseUri.UserInfo.Split(':', UserInfoParts);

        return new NpgsqlConnectionStringBuilder
        {
            Host = databaseUri.Host,
            Port = databaseUri.Port > 0 ? databaseUri.Port : DefaultPostgresPort,
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : null,
            Database = databaseUri.AbsolutePath.TrimStart('/'),
        }.ConnectionString;
    }
}
