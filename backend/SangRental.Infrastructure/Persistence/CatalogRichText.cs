using Ganss.Xss;
using AngleSharp.Html.Parser;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.WebUtilities;
namespace SangRental.Infrastructure.Persistence;
public static class CatalogRichText
{
    public const string Prefix = "SRHTML1:";
    private static string Sanitize(string html)
    {
        var sanitizer = new HtmlSanitizer();
        sanitizer.AllowedTags.Clear();
        foreach (var tag in new[] { "p", "br", "strong", "b", "i", "em", "ul", "ol", "li", "a", "h2", "h3", "blockquote", "figure", "img", "oembed", "video" }) sanitizer.AllowedTags.Add(tag);
        sanitizer.AllowedAttributes.Clear();
        sanitizer.AllowedAttributes.Add("href");
        sanitizer.AllowedAttributes.Add("src");
        sanitizer.AllowedAttributes.Add("alt");
        sanitizer.AllowedAttributes.Add("url");
        sanitizer.AllowedAttributes.Add("class");
        sanitizer.AllowedAttributes.Add("style");
        sanitizer.AllowedCssProperties.Clear();
        sanitizer.AllowedCssProperties.Add("width");
        sanitizer.AllowedAttributes.Add("controls");
        sanitizer.AllowedAttributes.Add("preload");
        sanitizer.AllowedClasses.Add("media");
        sanitizer.AllowedClasses.Add("image");
        sanitizer.AllowedClasses.Add("image_resized");
        sanitizer.AllowedClasses.Add("image-style-align-left");
        sanitizer.AllowedClasses.Add("image-style-align-center");
        sanitizer.AllowedClasses.Add("image-style-align-right");
        sanitizer.AllowedClasses.Add("content-align-left");
        sanitizer.AllowedClasses.Add("content-align-center");
        sanitizer.AllowedClasses.Add("content-align-right");
        sanitizer.AllowedSchemes.Clear();
        foreach (var scheme in new[] { "https", "http", "mailto" }) sanitizer.AllowedSchemes.Add(scheme);
        var document = new HtmlParser().ParseDocument(sanitizer.Sanitize(html));
        foreach (var element in document.QuerySelectorAll("[style]").ToArray())
        {
            var match = Regex.Match(element.GetAttribute("style") ?? "", @"\A\s*width\s*:\s*(\d{1,3}(?:\.\d{1,2})?)%\s*;?\s*\z", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            if (element.LocalName != "figure" || !element.ClassList.Contains("image") || !match.Success
                || !decimal.TryParse(match.Groups[1].Value, System.Globalization.NumberStyles.AllowDecimalPoint, System.Globalization.CultureInfo.InvariantCulture, out var width)
                || width <= 0 || width > 100)
                element.RemoveAttribute("style");
            else element.SetAttribute("style", $"width:{width.ToString(System.Globalization.CultureInfo.InvariantCulture)}%;");
        }
        foreach (var embed in document.QuerySelectorAll("oembed").ToArray())
            if (YouTubeId(embed.GetAttribute("url")) is null) embed.Remove();
        foreach (var video in document.QuerySelectorAll("video").ToArray())
        {
            var src = video.GetAttribute("src") ?? "";
            var local = Regex.IsMatch(src, @"\A/media/content/[a-f0-9]{32}\z", RegexOptions.CultureInvariant);
            var external = Uri.TryCreate(src, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps
                && uri.UserInfo.Length == 0 && (uri.AbsolutePath.EndsWith(".mp4", StringComparison.OrdinalIgnoreCase) || uri.AbsolutePath.EndsWith(".webm", StringComparison.OrdinalIgnoreCase));
            if (!local && !external) { video.Remove(); continue; }
            video.SetAttribute("controls", "");
            video.SetAttribute("preload", "metadata");
        }
        return document.Body!.InnerHtml;
    }
    private static string? YouTubeId(string? value)
    {
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps || !uri.IsDefaultPort || uri.UserInfo.Length != 0) return null;
        var host = uri.Host.ToLowerInvariant();
        var parts = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        string? id = null;
        if (host is "youtu.be" or "www.youtu.be") id = parts.Length == 1 ? parts[0] : null;
        else if (host is "youtube.com" or "www.youtube.com" or "m.youtube.com" or "youtube-nocookie.com" or "www.youtube-nocookie.com")
        {
            if (uri.AbsolutePath == "/watch") id = QueryHelpers.ParseQuery(uri.Query)["v"].FirstOrDefault();
            else if (parts.Length == 2 && parts[0] is "embed" or "shorts" or "live") id = parts[1];
        }
        return id is not null && Regex.IsMatch(id, @"\A[A-Za-z0-9_-]{11}\z") ? id : null;
    }
    public static string? ForStorage(string? value) => string.IsNullOrWhiteSpace(value) ? null : Prefix + Sanitize(value);
    public static string? ForPublic(string? value)
    {
        if (value is null || !value.StartsWith(Prefix, StringComparison.Ordinal)) return value;
        var document = new HtmlParser().ParseDocument(Sanitize(value[Prefix.Length..]));
        foreach (var embed in document.QuerySelectorAll("oembed").ToArray())
        {
            var id = YouTubeId(embed.GetAttribute("url"));
            if (id is null) { embed.Remove(); continue; }
            var frame = document.CreateElement("iframe");
            frame.SetAttribute("src", "https://www.youtube-nocookie.com/embed/" + id);
            frame.SetAttribute("title", "YouTube video");
            frame.SetAttribute("width", "100%");
            frame.SetAttribute("height", "315");
            frame.SetAttribute("loading", "lazy");
            frame.SetAttribute("allowfullscreen", "");
            embed.Replace(frame);
        }
        return Prefix + document.Body!.InnerHtml;
    }
}
