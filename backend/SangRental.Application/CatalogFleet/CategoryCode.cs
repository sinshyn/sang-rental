using System.ComponentModel.DataAnnotations;

namespace SangRental.Application.CatalogFleet;

public static class CategoryCode
{
    public static string FromName(string name)
    {
        var code = CatalogCodeNormalizer.Normalize(name);
        if (code.Length is 0 or > 64) throw new ValidationException("catalog.category_code_invalid");
        return code;
    }
}
