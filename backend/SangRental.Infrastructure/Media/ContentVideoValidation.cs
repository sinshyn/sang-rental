using System.Buffers.Binary;
using SangRental.Application.Media;

namespace SangRental.Infrastructure.Media;

// Verify the container structure and bounds. This does not decode every video frame.
public static class ContentVideoValidation
{
    public const long MaxBytes = 100L * 1024 * 1024;

    public static string DetectType(ReadOnlySpan<byte> bytes, long length)
    {
        if (length <= 0 || length > MaxBytes || length != bytes.Length) throw new MediaValidationException("media.video_size_invalid");
        if (IsMp4(bytes)) return "video/mp4";
        if (IsWebm(bytes)) return "video/webm";
        throw new MediaValidationException("media.video_type_invalid");
    }

    private static bool IsMp4(ReadOnlySpan<byte> data)
    {
        var position = 0; var ftyp = false; var moov = false; var mdat = false;
        while (position <= data.Length - 8)
        {
            var header = data[position..];
            ulong size = BinaryPrimitives.ReadUInt32BigEndian(header);
            var headerSize = 8;
            if (size == 1)
            {
                if (header.Length < 16) return false;
                size = BinaryPrimitives.ReadUInt64BigEndian(header[8..]); headerSize = 16;
            }
            else if (size == 0) size = (ulong)header.Length;
            if (size < (ulong)headerSize || size > (ulong)header.Length) return false;
            var box = header.Slice(4, 4);
            if (position == 0 && box.SequenceEqual("ftyp"u8) && size >= 16) ftyp = true;
            if (box.SequenceEqual("moov"u8) && size > (ulong)headerSize) moov = true;
            if (box.SequenceEqual("mdat"u8) && size > (ulong)headerSize) mdat = true;
            position += (int)size;
        }
        return position == data.Length && ftyp && moov && mdat;
    }

    private static bool IsWebm(ReadOnlySpan<byte> data)
    {
        if (data.Length < 24 || !data[..4].SequenceEqual(new byte[] { 0x1a, 0x45, 0xdf, 0xa3 })) return false;
        var headerLimit = Math.Min(data.Length, 4096);
        // DocType must occur in the EBML header before the segment begins.
        var segment = data[..headerLimit].IndexOf(new byte[] { 0x18, 0x53, 0x80, 0x67 });
        return segment > 8 && data.Slice(4, segment - 4).IndexOf("webm"u8) >= 0 && segment + 8 < data.Length;
    }
}
